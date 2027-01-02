import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { interpretFlow, stepOf, type FlowDraft, type IntentFlow } from "@/domain/operations/core/flow";
import { INTENT_RULES } from "@/domain/operations/core/intents";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import { baseWizardSteps, simpleBaseView } from "./index";

const base = { accountId: 20, accountKind: "CREDIT", amount: 4590, dueDate: "2026-03-05", description: "Padaria" } as const;
const draft = (patch: Partial<PartialOperationDraft> = {}): PartialOperationDraft => ({ nature: "PAY", base, categoryId: 1, subcategoryId: 2, newCategory: null, newSubcategory: null, intents: {}, ...patch });
const EVERYWHERE = ["description", "amount", "account", "date", "classification"];
const oneTimeFlow: IntentFlow = { key: "CREATE_ONE_TIME", addSteps: [], offerAt: EVERYWHERE, takesOver: true };
const suggestFlow: IntentFlow = { key: "SUGGEST_PAYMENT_METHOD", addSteps: [], offerAt: EVERYWHERE };
const INVOICE = { from: "2026-02-21", to: "2026-03-20", dueDate: "2026-03-28", label: "Março" };
const invoiceFlow: IntentFlow = { key: "CHOOSE_CARD_INVOICE", addSteps: [{ id: "invoice", order: 5100 }], offerAt: ["account", "date", "invoice"] };
const ALL_ON = { CREATE_ONE_TIME: {}, CLASSIFY_ONE_TIME: {}, SUGGEST_PAYMENT_METHOD: {}, SET_ONE_TIME_AMOUNT: {} };

function screens(viewport: "desktop" | "mobile", current = draft(), flows = [invoiceFlow]) {
    const flow = interpretFlow(current as FlowDraft, simpleBaseView.steps[viewport], flows, INTENT_RULES);
    const context = { host: { options: { accounts: [], categories: [], subcategories: [] }, searchTokens: async () => ({ success: true as const, data: [] }), stepOf: (id: string) => id, intentRows: [] }, replaced: flow.replaced, deferred: flow.deferred, hidesBase: false, futureRefusal: null, editAt: {}, summaries: () => [] };
    const steps = flow.steps.flatMap(({ id }) => (id === "invoice" ? [{ id, title: "Fatura" }] : baseWizardSteps(id, context)));
    return { offers: Object.keys(flow.offers), steps: steps.filter((step) => (step as { when?: (data: PartialOperationDraft) => boolean }).when?.(current) ?? true) };
}
const ids = (...args: Parameters<typeof screens>) => screens(...args).steps.map(({ id }) => id);

describe("lançamento simples: etapas", () => {
    it("no computador: o que é, com que e quanto, o resto; sem revisão", () => {
        expect(screens("desktop").steps.map(({ title }) => title)).toEqual(["Lançamento", "Pagamento", "Detalhes"]);
    });

    it("no celular: um assunto por tela, com o meio de pagamento antes do valor", () => {
        expect(ids("mobile")).toEqual(["nature", "description", "account", "amount", "date", "classification.category", "classification.subcategory", "review"]);
    });

    it("no celular, a fatura entra depois da data", () => {
        expect(ids("mobile", draft({ intents: { CHOOSE_CARD_INVOICE: INVOICE } })).slice(2, 6)).toEqual(["account", "amount", "date", "invoice"]);
        expect(screens("mobile").offers).toEqual(["account", "date", "invoice"]);
    });

    it("o pontual é oferecido em todas as etapas do lançamento, mesmo com a fatura ligada", () => {
        for (const intents of [{ CHOOSE_CARD_INVOICE: INVOICE }, ALL_ON]) {
            expect(screens("mobile", draft({ intents }), [oneTimeFlow]).offers).toEqual(EVERYWHERE);
        }
        expect(screens("desktop", draft(), [oneTimeFlow]).offers).toEqual(["launch", "funding", "details"]);
    });

    it("no celular, no pontual, a categoria, o meio de pagamento e o valor só viram etapa com a opção deles ligada", () => {
        const off = draft({ intents: { CREATE_ONE_TIME: {} } });
        expect(ids("mobile", off)).toEqual(["nature", "description", "date", "review"]);
        expect(ids("mobile", draft({ intents: { CREATE_ONE_TIME: {}, CLASSIFY_ONE_TIME: {} } }))).toEqual(ids("mobile").filter((id) => id !== "account" && id !== "amount"));
        expect(ids("mobile", draft({ intents: ALL_ON }))).toEqual(ids("mobile"));
        expect(screens("mobile", off, [suggestFlow]).offers).toEqual(EVERYWHERE);
        expect(screens("mobile", draft(), [suggestFlow]).offers).toEqual([]);
    });

    it("no computador, o que o pontual adia não tem etapa própria, preenchido ou não: são linhas da previsão", () => {
        for (const intents of [{ CREATE_ONE_TIME: {} }, ALL_ON]) {
            expect(screens("desktop", draft({ intents })).steps.map(({ title }) => title)).toEqual(["Lançamento", "Previsão"]);
        }
    });

    it("com o pontual ligado, a fatura deixa de ser oferecida", () => {
        expect(screens("mobile", draft({ intents: { CREATE_ONE_TIME: {} } })).offers).toEqual([]);
    });

    it("no celular, ao criar categoria, a cor e o ícone só viram etapa com a opção ligada", () => {
        const novo = { name: "Pets", color: "#10B981", icon: "Dog" };
        const both = { categoryId: null, subcategoryId: null, newCategory: novo, newSubcategory: novo };
        const created = (current: PartialOperationDraft) => ids("mobile", current).filter((id) => id.includes(".new"));

        expect(created(draft(both))).toEqual(["classification.newSubcategory.name"]);
        expect(created(draft({ ...both, intents: { STYLE_NEW_CATEGORY: {} } }))).toEqual(["", ".color", ".icon"].map((id) => `classification.newCategory${id}`).concat(["", ".color", ".icon"].map((id) => `classification.newSubcategory${id}`)));
        // Só a subcategoria é nova, e o nome dela já foi digitado na busca.
        expect(created(draft({ subcategoryId: null, newSubcategory: novo }))).toEqual([]);
    });

    it("cada assunto leva à etapa que o preenche", () => {
        const at = (viewport: "desktop" | "mobile") => EVERYWHERE.map((subject) => stepOf(simpleBaseView.steps[viewport], subject));
        expect(at("desktop")).toEqual(["launch", "funding", "funding", "details", "details"]);
        expect(at("mobile")).toEqual(EVERYWHERE);
    });

    it("no computador, a etapa feita diz o que foi preenchido", () => {
        const summaries = screens("desktop").steps.map((step) => (step as { summary?: (data: PartialOperationDraft) => string }).summary?.(draft()).replace(/\s/g, " "));
        expect(summaries).toEqual(["Padaria", "R$ 45,90", undefined]);
    });
});

describe("lançamento simples: o que cada etapa do computador exige", () => {
    const issues = (id: string, current: PartialOperationDraft) => {
        const step = screens("desktop", current).steps.find((candidate) => candidate.id === id) as unknown as { schema: z.ZodType };
        const result = step.schema.safeParse(current);
        return result.success ? [] : result.error.issues.map(({ path }) => path.join(".")).sort();
    };

    it("a descrição; o valor e a conta juntos; a data e a subcategoria juntas", () => {
        for (const id of ["launch", "funding", "details"]) expect(issues(id, draft())).toEqual([]);
        expect(issues("launch", draft({ base: { ...base, description: " " } }))).toEqual(["base.description"]);
        expect(issues("funding", draft({ base: { ...base, accountId: null, amount: 0 } }))).toEqual(["base.accountId", "base.amount"]);
        expect(issues("details", draft({ base: { ...base, dueDate: "" }, subcategoryId: null }))).toEqual(["base.dueDate", "subcategoryId"]);
    });

    it("no pontual, só a data", () => {
        const bare = { categoryId: null, subcategoryId: null, intents: { CREATE_ONE_TIME: {} } };
        expect(issues("details", draft({ ...bare, base: { ...base, accountId: null, amount: 0 } }))).toEqual([]);
        expect(issues("details", draft({ ...bare, base: { ...base, dueDate: "" } }))).toEqual(["base.dueDate"]);
    });
});
