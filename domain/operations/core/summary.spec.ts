import { describe, expect, it } from "vitest";
import { buildBaseSummary, sortSummaryCards } from "./summary";
import type { OperationOptions } from "../models/operation-options.schema";

const options: OperationOptions = {
    accounts: [{ id: 10, name: "Carteira", kind: "WALLET", subtitle: "Carteira", balance: 0, icon: null, color: null }],
    categories: [{ id: 1, name: "Mercado", icon: null, color: null }],
    subcategories: [{ id: 2, name: "Feira", icon: null, color: null, parentId: 1, parentName: "Mercado" }],
};

describe("buildBaseSummary", () => {
    it("monta as linhas da base com o caminho para editar cada uma", () => {
        const card = buildBaseSummary({ nature: "PAY", base: { accountId: 10, amount: 100, dueDate: "2026-03-05", description: "Feira" }, categoryId: 1, subcategoryId: 2 }, options);
        expect(card.badge).toEqual({ label: "Saída", tone: "danger" });
        expect(card.rows.map((r) => [r.id, r.stepId])).toEqual([["amount", "amount"], ["dueDate", "date"], ["description", "description"], ["account", "account"], ["classification", "classification"]]);
        expect(card.rows.find((r) => r.id === "classification")?.value).toEqual({ kind: "text", text: "Mercado > Feira" });
    });

    it("marca a classificação nova", () => {
        const card = buildBaseSummary({ nature: "RECEIVE", base: {}, newCategory: { name: "Pets" }, newSubcategory: { name: "Ração" } }, options);
        expect(card.rows.find((r) => r.id === "classification")?.value).toEqual({ kind: "text", text: "Pets > Ração (nova)" });
        expect(card.badge?.tone).toBe("success");
    });

    it("sem nada preenchido, os valores ficam vazios e a classificação não aparece", () => {
        const card = buildBaseSummary({}, options);
        expect(card.rows.find((r) => r.id === "amount")?.value).toBeNull();
        expect(card.rows.map((r) => r.id)).not.toContain("classification");
    });
});

describe("sortSummaryCards", () => {
    it("ordena por posição e ignora o que não tem cartão", () => {
        const a = { id: "b", order: 3100, title: "", icon: "", rows: [] };
        const b = { id: "a", order: 1000, title: "", icon: "", rows: [] };
        expect(sortSummaryCards([a, null, b]).map((c) => c.id)).toEqual(["a", "b"]);
    });
});

describe("buildBaseSummary com partes substituídas", () => {
    it("o valor e a data são editados no passo da intenção que tem o próprio", () => {
        const card = buildBaseSummary({ base: {} }, options, new Set(), { amount: "payment.amount", dueDate: "payment.date" });
        expect(card.rows.map((r) => [r.id, r.stepId]).slice(0, 2)).toEqual([["amount", "payment.amount"], ["dueDate", "payment.date"]]);
    });

    it("tira as linhas do que a base não faz", () => {
        const draft = { nature: "PAY" as const, base: { accountId: 10, amount: 100, dueDate: "2026-03-05", description: "" }, categoryId: 1, subcategoryId: 2 };
        const card = buildBaseSummary(draft, options, new Set(["entry", "classification", "description"] as const));
        expect(card.rows.map((r) => [r.id, r.label])).toEqual([["amount", "Valor"], ["dueDate", "Data da operação"], ["account", "Meio de Pagamento"]]);
    });
});
