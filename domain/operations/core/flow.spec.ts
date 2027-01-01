import { z } from "zod";
import type { IntentRule } from "./intents";
import { describe, expect, it } from "vitest";
import { interpretFlow, reconcileIntents, toggleIntent, type IntentFlow, type StepDecl } from "./flow";
import { INTENT_RULES } from "./intents";
import type { DraftShape } from "./intents/intent.types";

const validDraft = (patch: Partial<DraftShape> = {}): DraftShape => ({
    nature: "PAY",
    base: { accountId: 10, accountKind: "WALLET", amount: 4590, dueDate: "2026-03-05", description: "Padaria" },
    categoryId: 1,
    subcategoryId: 2,
    newCategory: null,
    newSubcategory: null,
    intents: {},
    ...patch,
});
const cardDraft = (patch: Partial<DraftShape> = {}): DraftShape =>
    validDraft({ base: { accountId: 20, accountKind: "CREDIT", amount: 4590, dueDate: "2026-03-05", description: "Mercado" }, ...patch });
const INVOICE = { from: "2026-02-21", to: "2026-03-20", dueDate: "2026-03-28", label: "Março 2026" };


const BASE: StepDecl[] = [
    { id: "details", order: 2000 },
    { id: "account", order: 3000 },
    { id: "amount", order: 4000 },
    { id: "review", order: 9000 },
];

const invoiceFlow: IntentFlow = {
    key: "CHOOSE_CARD_INVOICE",
    addSteps: [{ id: "invoice", order: 3100 }],
    offerAt: ["account", "invoice", "amount"],
    offerWhen: (_draft, pointers) => pointers.accountKind === "CREDIT",
};

describe("interpretFlow", () => {
    it("sem intenção ativa o fluxo é só a base e nada é oferecido em conta de carteira", () => {
        const flow = interpretFlow(validDraft(), BASE, [invoiceFlow], INTENT_RULES);
        expect(flow.steps.map((s) => s.id)).toEqual(["details", "account", "amount", "review"]);
        expect(flow.offers).toEqual({});
    });

    it("a fatura é oferecida nos passos declarados quando a conta é cartão", () => {
        const flow = interpretFlow(cardDraft(), BASE, [invoiceFlow], INTENT_RULES);
        expect(flow.offers).toEqual({ account: ["CHOOSE_CARD_INVOICE"], invoice: ["CHOOSE_CARD_INVOICE"], amount: ["CHOOSE_CARD_INVOICE"] });
        expect(flow.steps.map((s) => s.id)).not.toContain("invoice");
    });

    it("com a intenção ativa, o passo dela entra na posição declarada", () => {
        const flow = interpretFlow(cardDraft({ intents: { CHOOSE_CARD_INVOICE: INVOICE } }), BASE, [invoiceFlow], INTENT_RULES);
        expect(flow.steps.map((s) => s.id)).toEqual(["details", "account", "invoice", "amount", "review"]);
        expect(flow.active).toEqual(["CHOOSE_CARD_INVOICE"]);
    });

    it("na base liquidar, entra só a intenção que a complementa", () => {
        const flow = interpretFlow(cardDraft({ kind: { key: "PAY_CYCLE", slice: {} }, intents: { CHOOSE_CARD_INVOICE: INVOICE, CREATE_ONE_TIME: {} } }), BASE, [invoiceFlow], INTENT_RULES);
        expect(flow.steps.map((s) => s.id)).toEqual(["details", "account", "invoice", "amount", "review"]);
        expect(flow.active).toEqual(["CHOOSE_CARD_INVOICE"]);
    });
});

describe("reconcileIntents", () => {
    it("desliga a fatura quando a conta deixa de ser cartão", () => {
        const draft = validDraft({ intents: { CHOOSE_CARD_INVOICE: INVOICE } });
        const result = reconcileIntents(draft, [invoiceFlow], INTENT_RULES);
        expect(result.changed).toBe(true);
        expect(result.intents.CHOOSE_CARD_INVOICE).toBeNull();
    });

    it("mantém a fatura no cartão", () => {
        expect(reconcileIntents(cardDraft({ intents: { CHOOSE_CARD_INVOICE: INVOICE } }), [invoiceFlow], INTENT_RULES).changed).toBe(false);
    });

    it("ativa sozinha quando autoActivateWhen manda, com a fatia inicial", () => {
        const auto: IntentFlow = { ...invoiceFlow, autoActivateWhen: () => true };
        const result = reconcileIntents(cardDraft(), [auto], INTENT_RULES);
        expect(result.intents.CHOOSE_CARD_INVOICE).toEqual({ from: "", to: "", dueDate: "", label: "" });
    });

    it("ativa as implicadas e respeita requires e excludes (regras hipotéticas)", () => {
        const make = (key: string, extra: object = {}) => ({ key, slice: INTENT_RULES[0].slice, initialSlice: () => ({}), ...extra });
        const rules = [make("A", { implies: ["B"] }), make("B"), make("C", { excludes: ["A"] }), make("D", { requires: ["Z"] })];
        const flows: IntentFlow[] = ["A", "B", "C", "D"].map((key) => ({ key, addSteps: [], autoActivateWhen: () => key === "C" || key === "D" }));
        const result = reconcileIntents(validDraft({ intents: { A: {} } }), flows, rules);
        expect(result.intents.B).toEqual({});
        expect(result.intents.C).toBeUndefined();
        expect(result.intents.D).toBeUndefined();
    });

    it("sem intenção e sem ativação automática, nada muda (propriedade 1)", () => {
        expect(reconcileIntents(validDraft(), [invoiceFlow], INTENT_RULES)).toEqual({ intents: {}, changed: false });
    });
});

/** Intenção fictícia que grava no lugar do lançamento comum e só aceita carteira. */
const replacing = {
    key: "REPLACES_ENTRY",
    slice: z.object({ target: z.number() }),
    replaces: ["entry", "classification", "description"],
    acceptsAccount: (kind) => kind === "WALLET",
} satisfies IntentRule<string, { target: number }>;

describe("fluxo com partes substituídas", () => {
    const steps: StepDecl[] = [...BASE, { id: "classification", order: 5000, parts: ["classification"] }];
    const rules = [...INTENT_RULES, replacing];

    it("o passo da parte substituída some; os outros ficam", () => {
        const flow = interpretFlow(cardDraft({ intents: { REPLACES_ENTRY: { target: 7 } } }), steps, [invoiceFlow], rules);
        expect(flow.steps.map((s) => s.id)).toEqual(["details", "account", "amount", "review"]);
        expect([...flow.replaced]).toEqual(["entry", "classification", "description"]);
    });

    it("a intenção que ajusta a parte substituída não é oferecida", () => {
        expect(interpretFlow(cardDraft({ intents: { REPLACES_ENTRY: { target: 7 } } }), steps, [invoiceFlow], rules).offers).toEqual({});
    });

    it("sem a intenção, nenhum passo some", () => {
        const flow = interpretFlow(cardDraft(), steps, [invoiceFlow], rules);
        expect(flow.steps.map((s) => s.id)).toContain("classification");
        expect(flow.replaced.size).toBe(0);
    });
});

/** Intenção fictícia que grava no lugar do lançamento e, na tela, toma o lugar de quem está ligada. */
const taking: IntentRule = { key: "TAKES_OVER", slice: z.object({}), replaces: ["entry"] };
const takingFlow: IntentFlow = { key: "TAKES_OVER", addSteps: [], offerAt: ["account"], takesOver: true };

describe("opção que desliga a outra", () => {
    const rules = [...INTENT_RULES, taking];
    const withInvoice = cardDraft({ intents: { CHOOSE_CARD_INVOICE: INVOICE } });
    const offersOf = (draft: DraftShape, flow = takingFlow) => interpretFlow(draft, BASE, [invoiceFlow, flow], rules).offers.account;

    it("aparece mesmo com a que conflita ligada; sem `takesOver`, não", () => {
        expect(offersOf(withInvoice)).toEqual(["CHOOSE_CARD_INVOICE", "TAKES_OVER"]);
        expect(offersOf(withInvoice, { ...takingFlow, takesOver: false })).toEqual(["CHOOSE_CARD_INVOICE"]);
    });

    it("ligada, a outra deixa de aparecer", () => {
        expect(offersOf(cardDraft({ intents: { TAKES_OVER: {} } }))).toEqual(["TAKES_OVER"]);
    });

    it("não aparece na base que não complementa", () => {
        expect(offersOf(cardDraft({ kind: { key: "PAY_CYCLE", slice: {} } }))).toEqual(["CHOOSE_CARD_INVOICE"]);
    });

    it("ligar desliga a que conflita; desligar mexe só nela", () => {
        expect(toggleIntent(withInvoice, "TAKES_OVER", rules)).toEqual({ CHOOSE_CARD_INVOICE: null, TAKES_OVER: {} });
        expect(toggleIntent(cardDraft({ intents: { TAKES_OVER: {} } }), "TAKES_OVER", rules)).toEqual({ TAKES_OVER: null });
    });

    it("ligar uma opção comum usa a fatia inicial dela", () => {
        expect(toggleIntent(cardDraft(), "CHOOSE_CARD_INVOICE", rules)).toEqual({ CHOOSE_CARD_INVOICE: { from: "", to: "", dueDate: "", label: "" } });
    });
});

describe("categoria e meio de pagamento do pontual", () => {
    const empty = { categoryId: null, subcategoryId: null };

    it("o que já foi escolhido não se perde ao virar pontual; o que não foi segue sem", () => {
        expect(toggleIntent(validDraft(), "CREATE_ONE_TIME", INTENT_RULES)).toEqual({ CREATE_ONE_TIME: {}, CLASSIFY_ONE_TIME: {}, SUGGEST_PAYMENT_METHOD: {}, SET_ONE_TIME_AMOUNT: {} });
        expect(toggleIntent(validDraft(empty), "CREATE_ONE_TIME", INTENT_RULES)).toEqual({ CREATE_ONE_TIME: {}, SUGGEST_PAYMENT_METHOD: {}, SET_ONE_TIME_AMOUNT: {} });
        const noAccount = { ...validDraft(empty), base: { ...validDraft().base, accountId: null, accountKind: null } };
        expect(toggleIntent(noAccount, "CREATE_ONE_TIME", INTENT_RULES)).toEqual({ CREATE_ONE_TIME: {}, SET_ONE_TIME_AMOUNT: {} });
    });

    it("saem junto com o pontual", () => {
        const draft = validDraft({ intents: { CREATE_ONE_TIME: null, CLASSIFY_ONE_TIME: {}, SUGGEST_PAYMENT_METHOD: {} } });
        expect(reconcileIntents(draft, [], INTENT_RULES).intents).toEqual({ CREATE_ONE_TIME: null, CLASSIFY_ONE_TIME: null, SUGGEST_PAYMENT_METHOD: null });
    });
});
