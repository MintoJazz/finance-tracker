import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { interpretFlow, stepOf, type FlowDraft, type IntentFlow } from "@/domain/operations/core/flow";
import { INTENT_RULES } from "@/domain/operations/core/intents";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import { baseWizardSteps, simpleBaseView } from "./index";

const base = { accountId: 20, accountKind: "CREDIT", amount: 4590, dueDate: "2026-03-05", description: "Padaria" } as const;
const draft = (patch: Partial<PartialOperationDraft> = {}): PartialOperationDraft => ({ nature: "PAY", base, categoryId: 1, subcategoryId: 2, newCategory: null, newSubcategory: null, intents: {}, ...patch });
const oneTimeFlow: IntentFlow = { key: "CREATE_ONE_TIME", addSteps: [], offerAt: ["details", "classification", "account", "amount"], takesOver: true };
const suggestFlow: IntentFlow = { key: "SUGGEST_PAYMENT_METHOD", addSteps: [], offerAt: ["details", "classification", "account", "amount"] };
const classifyFlow: IntentFlow = { key: "CLASSIFY_ONE_TIME", addSteps: [], offerAt: ["details", "classification"] };
const INVOICE = { from: "2026-02-21", to: "2026-03-20", dueDate: "2026-03-28", label: "Março" };
const invoiceFlow: IntentFlow = { key: "CHOOSE_CARD_INVOICE", addSteps: [{ id: "invoice", order: 3100 }], offerAt: ["account", "invoice", "amount"] };

function screens(viewport: "desktop" | "mobile", current = draft(), flows = [invoiceFlow]) {
    const flow = interpretFlow(current as FlowDraft, simpleBaseView.steps[viewport], flows, INTENT_RULES);
    const context = { viewport, options: { accounts: [], categories: [], subcategories: [] }, searchTokens: async () => ({ success: true as const, data: [] }), replaced: flow.replaced, hidesBase: false, futureRefusal: null, editAt: {}, stepOf: (id: string) => id, summaries: () => [] };
    const steps = flow.steps.flatMap(({ id }) => (id === "invoice" ? [{ id }] : baseWizardSteps(id, context)));
    return { offers: Object.keys(flow.offers), steps: steps.filter((step) => (step as { when?: (data: PartialOperationDraft) => boolean }).when?.(current) ?? true) };
}
const ids = (...args: Parameters<typeof screens>) => screens(...args).steps.map(({ id }) => id);

describe("lançamento simples: etapas", () => {
    it("no computador: o que é, com que e quanto, revisão", () => {
        expect(ids("desktop")).toEqual(["nature", "identity", "funding", "review"]);
    });

    it("no celular: a mesma ordem, um assunto por tela", () => {
        expect(ids("mobile")).toEqual(["nature", "details.description", "details.date", "classification.category", "classification.subcategory", "account", "amount", "review"]);
    });

    it("a fatura entra depois do meio de pagamento, nos dois", () => {
        const current = draft({ intents: { CHOOSE_CARD_INVOICE: INVOICE } });
        expect(ids("desktop", current)).toEqual(["nature", "identity", "funding", "invoice", "review"]);
        expect(ids("mobile", current).slice(-4)).toEqual(["account", "invoice", "amount", "review"]);
    });

    it("a fatura é oferecida uma vez na etapa que reúne a conta e o valor", () => {
        expect(screens("desktop").offers).toEqual(["funding", "invoice"]);
        expect(screens("mobile").offers).toEqual(["account", "invoice", "amount"]);
    });

    it("o pontual é oferecido nas etapas do lançamento, mesmo com a fatura ligada, e não acrescenta etapa", () => {
        const invoice = draft({ intents: { CHOOSE_CARD_INVOICE: INVOICE } });
        const on = draft({ intents: { CREATE_ONE_TIME: {}, CLASSIFY_ONE_TIME: {}, SUGGEST_PAYMENT_METHOD: {}, SET_ONE_TIME_AMOUNT: {} } });
        for (const current of [invoice, on]) {
            expect(screens("desktop", current, [oneTimeFlow]).offers).toEqual(["identity", "funding"]);
            expect(screens("mobile", current, [oneTimeFlow]).offers).toEqual(["details", "classification", "account", "amount"]);
        }
        expect(ids("desktop", on)).toEqual(ids("desktop"));
    });

    it("no pontual, a categoria, o meio de pagamento e o valor só viram etapa com a opção deles ligada", () => {
        const off = draft({ intents: { CREATE_ONE_TIME: {} }, newSubcategory: { name: "Ração", color: null, icon: null } });
        const on = draft({ intents: { CREATE_ONE_TIME: {}, CLASSIFY_ONE_TIME: {}, SUGGEST_PAYMENT_METHOD: {}, SET_ONE_TIME_AMOUNT: {} } });
        const classified = draft({ intents: { CREATE_ONE_TIME: {}, CLASSIFY_ONE_TIME: {} } });
        expect(ids("mobile", off)).toEqual(["nature", "details.description", "details.date", "review"]);
        expect(ids("mobile", classified)).toEqual(ids("mobile").filter((id) => id !== "account" && id !== "amount"));
        expect(ids("desktop", off)).toEqual(["nature", "identity", "review"]);
        expect(ids("mobile", on)).toEqual(ids("mobile"));
        expect(screens("desktop", off, [classifyFlow]).offers).toEqual(["identity"]);
        expect(screens("desktop", draft(), [classifyFlow]).offers).toEqual([]);
        expect(screens("desktop", off, [suggestFlow]).offers).toEqual(["identity", "funding"]);
        expect(screens("desktop", draft(), [suggestFlow]).offers).toEqual([]);
    });

    it("com o pontual ligado, a fatura deixa de ser oferecida", () => {
        expect(screens("mobile", draft({ intents: { CREATE_ONE_TIME: {} } })).offers).toEqual([]);
    });

    it("ao criar categoria, a cor e o ícone só viram etapa com a opção ligada", () => {
        const novo = { name: "Pets", color: "#10B981", icon: "Dog" };
        const both = { categoryId: null, subcategoryId: null, newCategory: novo, newSubcategory: novo };
        const styled = { intents: { STYLE_NEW_CATEGORY: {} } };
        const created = (viewport: "desktop" | "mobile", current: PartialOperationDraft) => ids(viewport, current).filter((id) => id.includes(".new"));

        expect(created("desktop", draft(both))).toEqual([]);
        expect(created("mobile", draft(both))).toEqual(["classification.newSubcategory.name"]);
        expect(created("desktop", draft({ ...both, ...styled }))).toEqual(["identity.newCategory", "identity.newSubcategory"]);
        expect(created("mobile", draft({ ...both, ...styled }))).toEqual(["", ".color", ".icon"].map((id) => `classification.newCategory${id}`).concat(["", ".color", ".icon"].map((id) => `classification.newSubcategory${id}`)));
        // Só a subcategoria é nova, e o nome dela já foi digitado na busca.
        expect(created("mobile", draft({ subcategoryId: null, newSubcategory: novo }))).toEqual([]);
    });

    it("a revisão leva cada linha à etapa que a preenche", () => {
        const at = (viewport: "desktop" | "mobile") => ["dueDate", "details", "classification", "account", "amount"].map((subject) => stepOf(simpleBaseView.steps[viewport], subject));
        expect(at("desktop")).toEqual(["dueDate", "identity", "identity", "funding", "funding"]);
        expect(at("mobile")).toEqual(["dueDate", "details", "classification", "account", "amount"]);
    });
});

describe("lançamento simples: o que cada etapa do computador exige", () => {
    const issues = (id: string, current: PartialOperationDraft) => {
        const step = screens("desktop").steps.find((candidate) => candidate.id === id) as unknown as { schema: z.ZodType };
        const result = step.schema.safeParse(current);
        return result.success ? [] : result.error.issues.map(({ path }) => path.join("."));
    };

    it("a data e a subcategoria; os dois erros aparecem juntos", () => {
        expect(issues("identity", draft())).toEqual([]);
        const novo = { name: "", color: "#10B981", icon: "Dog" };
        expect(issues("identity", draft({ categoryId: null, subcategoryId: null, newCategory: { ...novo, name: "Pets" }, newSubcategory: novo }))).toEqual(["subcategoryId"]);
        expect(issues("identity", draft({ base: { ...base, dueDate: "" }, subcategoryId: null })).sort()).toEqual(["base.dueDate", "subcategoryId"]);
    });

    it("no pontual, a conta e o valor só são pedidos com a opção de cada um ligada", () => {
        const funding = (intents: PartialOperationDraft["intents"]) => {
            const current = draft({ base: { ...base, accountId: null, accountKind: null, amount: 0 }, intents });
            const step = screens("desktop", current).steps.find(({ id }) => id === "funding") as unknown as { schema: z.ZodType; fields: unknown[] };
            return [step.fields.length, step.schema.safeParse(current).error?.issues.map(({ path }) => path.join(".")).sort()];
        };
        expect(funding({ CREATE_ONE_TIME: {}, SET_ONE_TIME_AMOUNT: {} })).toEqual([1, ["base.amount"]]);
        expect(funding({ CREATE_ONE_TIME: {}, SUGGEST_PAYMENT_METHOD: {} })).toEqual([1, ["base.accountId"]]);
        expect(funding({ CREATE_ONE_TIME: {}, SUGGEST_PAYMENT_METHOD: {}, SET_ONE_TIME_AMOUNT: {} })).toEqual([2, ["base.accountId", "base.amount"]]);
    });

    it("a conta e o valor; os dois erros aparecem juntos", () => {
        expect(issues("funding", draft())).toEqual([]);
        expect(issues("funding", draft({ base: { ...base, accountId: undefined, amount: 0 } })).sort()).toEqual(["base.accountId", "base.amount"]);
    });
});
