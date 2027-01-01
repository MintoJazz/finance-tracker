import { describe, expect, it } from "vitest";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import { createOneTimeExtension } from "./presentation";

const options = {
    accounts: [{ id: 10, name: "Nubank", icon: null, color: null, kind: "WALLET" as const, subtitle: "Carteira", balance: 0 }],
    categories: [{ id: 1, name: "Casa", icon: null, color: null }],
    subcategories: [{ id: 2, name: "Reparos", parentId: 1, parentName: "Casa", icon: null, color: null }],
};
const draft = (patch: Partial<PartialOperationDraft> = {}): PartialOperationDraft => ({
    nature: "PAY", categoryId: 1, subcategoryId: 2, intents: { CREATE_ONE_TIME: {}, CLASSIFY_ONE_TIME: {}, SUGGEST_PAYMENT_METHOD: {}, SET_ONE_TIME_AMOUNT: {} },
    base: { amount: 85000, dueDate: "2027-01-15", description: "Conserto", accountId: 10, accountKind: "WALLET" }, ...patch,
});
const card = (current: PartialOperationDraft) => createOneTimeExtension.summary?.(current, options);
const text = (current: PartialOperationDraft, id: string) => card(current)?.rows.find((row) => row.id === id)?.value;

describe("createOneTimeExtension", () => {
    it("a revisão tem um cartão só, com os textos do acordo", () => {
        expect(card(draft())).toMatchObject({ title: "Lançamento marcado", badge: { label: "A pagar" } });
        expect(card(draft())?.rows.map(({ label, stepId }) => [label, stepId])).toEqual([
            ["Valor", "amount"], ["Data prevista", "date"], ["Descrição", "description"], ["Meio de pagamento sugerido", "account"], ["Categoria", "classification"],
        ]);
        expect(card(draft())?.footer).toBeUndefined();
        expect(createOneTimeExtension.replacesBaseSummary).toBe(true);
    });

    it("a receber muda o marcador", () => {
        expect(card(draft({ nature: "RECEIVE" }))?.badge).toEqual({ label: "A receber", tone: "success" });
        expect(text(draft(), "account")).toEqual({ kind: "text", text: "Nubank" });
    });

    it("sem o valor, a categoria nem o meio de pagamento, a revisão diz quando serão pedidos", () => {
        expect(card(draft({ intents: { CREATE_ONE_TIME: {} } }))?.rows.slice(-3)).toEqual([
            { id: "amount", label: "Valor", value: { kind: "text", text: "Informar ao pagar" } },
            { id: "account", label: "Meio de pagamento", value: { kind: "text", text: "Escolher ao pagar" } },
            { id: "classification", label: "Categoria", value: { kind: "text", text: "Escolher ao pagar" } },
        ]);
    });

    it("não aparece com a opção desligada", () => {
        expect(card(draft({ intents: { CREATE_ONE_TIME: null as never } }))).toBeNull();
    });
});
