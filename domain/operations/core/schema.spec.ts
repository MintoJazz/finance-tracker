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
