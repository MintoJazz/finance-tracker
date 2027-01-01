import { z } from "zod";
import type { IntentRule } from "./intents";
import { describe, expect, it } from "vitest";
import { INTENT_RULES } from "./intents";
import { composeDraftSchema } from "./schema";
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


const schema = composeDraftSchema(INTENT_RULES);
const firstError = (input: unknown) => {
    const result = schema.safeParse(input);
    return result.success ? null : result.error.issues[0]?.message;
};

describe("composeDraftSchema", () => {
    it("aceita o caso mínimo: sem intenção, só a base e a classificação", () => {
        expect(schema.safeParse(validDraft()).success).toBe(true);
    });

    it("subcategoria é obrigatória", () => {
        expect(firstError(validDraft({ subcategoryId: null }))).toBe("Selecione ou crie uma subcategoria");
    });

    it("aceita a classificação nova", () => {
        const draft = validDraft({ categoryId: null, subcategoryId: null, newCategory: { name: "Pets" }, newSubcategory: { name: "Ração" } });
        expect(schema.safeParse(draft).success).toBe(true);
    });

    it("recebimento em cartão é recusado, com mensagem para o usuário", () => {
        expect(firstError(cardDraft({ nature: "RECEIVE" }))).toBe("Cartão de crédito não é permitido em operações de recebimento.");
    });

    it("a fatura vale em compra no cartão", () => {
        expect(schema.safeParse(cardDraft({ intents: { CHOOSE_CARD_INVOICE: INVOICE } })).success).toBe(true);
    });

    it("a fatura em conta de carteira é recusada, sem a chave técnica na mensagem", () => {
        const message = firstError(validDraft({ intents: { CHOOSE_CARD_INVOICE: INVOICE } }));
        expect(message).toBe("A fatura só pode ser escolhida em compras no cartão.");
        expect(message).not.toMatch(/CHOOSE_CARD_INVOICE/);
    });

    it("fatura sem escolher é recusada", () => {
        expect(firstError(cardDraft({ intents: { CHOOSE_CARD_INVOICE: { from: "", to: "", dueDate: "", label: "" } } }))).toBe("Selecione uma fatura válida");
    });

    it("intenção desconhecida é recusada em português", () => {
        expect(firstError({ ...validDraft(), intents: { OUTRA: {} } })).toBe("Essa opção da operação não existe.");
    });

    it("intenção desligada (null) é o mesmo que ausente", () => {
        expect(schema.safeParse(validDraft({ intents: { CHOOSE_CARD_INVOICE: null } as never })).success).toBe(true);
    });

    it("valor, conta e descrição obrigatórios", () => {
        expect(firstError({ ...validDraft(), base: { ...validDraft().base, amount: 0 } })).toBe("O valor deve ser maior que zero");
        expect(firstError({ ...validDraft(), base: { ...validDraft().base, description: " " } })).toBe("Informe uma descrição para a operação");
    });

    it("requires e excludes entre intenções (regras hipotéticas)", () => {
        const make = (key: string, extra: object) => ({ key, slice: INTENT_RULES[0].slice, ...extra });
        const hypothetical = composeDraftSchema([make("A", { requires: ["B"] }), make("B", { excludes: ["C"] }), make("C", {})]);
        const slice = INVOICE;
        const base = validDraft();
        expect(hypothetical.safeParse({ ...base, intents: { A: slice } }).error?.issues[0].message).toContain("depende");
        expect(hypothetical.safeParse({ ...base, intents: { A: slice, B: slice, C: slice } }).error?.issues[0].message).toContain("junto");
    });
});

/** Intenção fictícia que grava no lugar do lançamento comum e só aceita carteira. */
const replacing = {
    key: "REPLACES_ENTRY",
    slice: z.object({ target: z.number() }),
    replaces: ["entry", "classification", "description"],
    acceptsAccount: (kind) => kind === "WALLET",
} satisfies IntentRule<string, { target: number }>;

describe("composeDraftSchema com partes substituídas", () => {
    const extended = composeDraftSchema([...INTENT_RULES, replacing]);
    const draft = (patch: Partial<DraftShape> = {}) => validDraft({ categoryId: null, subcategoryId: null, intents: { REPLACES_ENTRY: { target: 7 } }, ...patch });
    const errorsOf = (input: unknown) => extended.safeParse(input).error?.issues.map(({ message }) => message);

    it("não exige descrição nem categoria", () => {
        expect(extended.safeParse(draft({ base: { ...validDraft().base, description: "" } })).success).toBe(true);
    });

    it("descarta o que vier nas partes substituídas", () => {
        expect(extended.parse(draft({ categoryId: 1, subcategoryId: 2 }))).toMatchObject({ base: { description: "" }, categoryId: null, subcategoryId: null });
    });

    it("com a intenção desligada, volta a exigir as duas", () => {
        expect(errorsOf(draft({ intents: { REPLACES_ENTRY: null } }))).toEqual(["Selecione ou crie uma subcategoria"]);
        expect(errorsOf(validDraft({ base: { ...validDraft().base, description: "" } }))).toEqual(["Informe uma descrição para a operação"]);
    });

    it("continua exigindo o que a base ainda faz, e a fatia da intenção", () => {
        expect(errorsOf(draft({ base: { ...validDraft().base, amount: 0 } }))).toEqual(["O valor deve ser maior que zero"]);
        expect(extended.safeParse(draft({ intents: { REPLACES_ENTRY: {} } })).success).toBe(false);
    });

    it("recusa a conta que a intenção não aceita", () => {
        expect(errorsOf(draft({ base: cardDraft().base }))).toEqual(["Um cartão de crédito não serve para esta operação. Escolha outra conta."]);
    });

    it("não convive com a intenção que ajusta a parte substituída", () => {
        const both = draft({ base: cardDraft().base, intents: { REPLACES_ENTRY: { target: 7 }, CHOOSE_CARD_INVOICE: INVOICE } });
        expect(errorsOf(both)).toContainEqual(expect.stringContaining("junto"));
    });

    it("com a conta substituída, ela não é pedida", () => {
        const noAccount: IntentRule = { key: "NO_ACCOUNT", slice: z.object({}), replaces: ["entry", "account"] };
        const { amount, dueDate, description } = validDraft().base;
        expect(composeDraftSchema([noAccount]).safeParse({ ...validDraft(), base: { amount, dueDate, description }, intents: { NO_ACCOUNT: {} } }).success).toBe(true);
    });
});

describe("composeDraftSchema com a conta opcional", () => {
    const optional: IntentRule = { key: "OPTIONAL_ACCOUNT", slice: z.object({}), replaces: ["entry"], optionalAccount: true };
    const extended = composeDraftSchema([...INTENT_RULES, optional]);
    const parse = (account: object, patch: Partial<DraftShape> = {}) => {
        const { amount, dueDate, description } = validDraft().base;
        return extended.safeParse({ ...validDraft({ intents: { OPTIONAL_ACCOUNT: {} }, ...patch }), base: { amount, dueDate, description, ...account } });
    };
    const messageOf = (result: ReturnType<typeof parse>) => result.error?.issues[0]?.message;

    it.each([["ausente", {}], ["desmarcada", { accountId: null, accountKind: null }]])("aceita a conta %s", (_name, account) => {
        const result = parse(account);
        expect(result.success).toBe(true);
        expect([result.data?.base.accountId, result.data?.base.accountKind]).toEqual([undefined, undefined]);
    });

    it("sem a intenção, a conta continua obrigatória, inclusive ao liquidar um ciclo", () => {
        const slice = { cycle: { type: "RECURRENCE", id: 40, from: "2026-12-01" }, remaining: 0, total: 4590, needsCategory: false, preview: { agreement: { id: 40, name: "x", icon: null, color: null }, parcel: null, dueDate: "2026-12-10", expected: 4590 } };
        expect(messageOf(parse({}, { intents: { OPTIONAL_ACCOUNT: null } }))).toBe("Selecione onde a operação será registrada");
        expect(messageOf(parse({}, { intents: {}, kind: { key: "PAY_CYCLE", slice } }))).toBe("Selecione onde a operação será registrada");
        expect(parse({}, { kind: { key: "PAY_CYCLE", slice } }).success).toBe(false);
    });

    it("ao pagar um acordo sem categoria, ela é exigida; nos outros, é descartada", () => {
        const slice = { cycle: { type: "RECURRENCE", id: 40, from: "2026-12-01" }, remaining: 0, total: 4590, needsCategory: true, preview: { agreement: { id: 40, name: "x", icon: null, color: null }, parcel: null, dueDate: "2026-12-10", expected: 4590 } };
        const pay = (needsCategory: boolean, subcategoryId: number | null) => parse({ accountId: 10, accountKind: "WALLET" }, { intents: {}, subcategoryId, kind: { key: "PAY_CYCLE", slice: { ...slice, needsCategory } } });
        expect(messageOf(pay(true, null))).toBe("Selecione ou crie uma subcategoria");
        expect(pay(true, 2).data?.subcategoryId).toBe(2);
        expect(pay(false, 2).data?.subcategoryId).toBeNull();
    });

    it("escolhida, passa pelas mesmas conferências; pela metade, é recusada", () => {
        expect(parse({ accountId: 10, accountKind: "WALLET" }).success).toBe(true);
        expect(messageOf(parse({ accountId: 20, accountKind: "CREDIT" }, { nature: "RECEIVE" }))).toMatch(/não é permitido/);
        expect(parse({ accountId: 10 }).success).toBe(false);
        expect(parse({ accountKind: "WALLET" }).success).toBe(false);
    });
});
