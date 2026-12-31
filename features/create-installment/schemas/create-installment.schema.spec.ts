import assert from "node:assert/strict";
import { describe, it } from "vitest";
import {
    InstallmentFormSchema,
    InstallmentMainStepSchema,
    type InstallmentFormValues,
} from "./create-installment.schema";

const base: InstallmentFormValues = {
    name: "iPhone",
    totalAmount: 960000,
    totalInstallments: 12,
    purchaseDate: "2026-11-20",
    paymentMethod: { id: 1, kind: "CREDIT" },
    categoryId: 1,
    newCategory: null,
    subcategoryId: 11,
    newSubcategory: null,
};

const firstMessage = (data: unknown) => {
    const r = InstallmentFormSchema.safeParse(data);
    return r.success ? null : r.error.issues[0].message;
};

describe("InstallmentFormSchema", () => {
    it("aceita parcelamento na fatura com cartão", () => {
        assert.equal(InstallmentFormSchema.safeParse(base).success, true);
    });

    it("aceita uma carteira e também nenhum meio (mês a mês)", () => {
        assert.equal(firstMessage({ ...base, paymentMethod: { id: 2, kind: "WALLET" } }), null);
        assert.equal(firstMessage({ ...base, paymentMethod: null }), null);
    });

    it("rejeita um meio que não é carteira nem cartão", () => {
        assert.notEqual(firstMessage({ ...base, paymentMethod: { id: 2, kind: "PAYABLE" } }), null);
    });

    it("rejeita número de parcelas fora de 2..120", () => {
        assert.notEqual(firstMessage({ ...base, totalInstallments: 1 }), null);
        assert.notEqual(firstMessage({ ...base, totalInstallments: 121 }), null);
    });

    it("rejeita valor total zerado", () => {
        assert.notEqual(firstMessage({ ...base, totalAmount: 0 }), null);
    });

    it("exige exatamente uma subcategoria (existente ou nova)", () => {
        assert.equal(
            firstMessage({ ...base, subcategoryId: null }),
            "Selecione ou crie uma subcategoria"
        );
        assert.equal(
            InstallmentFormSchema.safeParse({
                ...base,
                categoryId: null,
                subcategoryId: null,
                newCategory: { name: "Eletrônicos", color: "#06B6D4", icon: "Tag" },
                newSubcategory: { name: "Celulares", color: "#06B6D4", icon: "Tag" },
            }).success,
            true
        );
    });
});

describe("InstallmentMainStepSchema", () => {
    it("aceita rascunho de categoria nova ainda sem nome", () => {
        const r = InstallmentMainStepSchema.safeParse({
            ...base,
            categoryId: null,
            subcategoryId: null,
            newCategory: { name: "", color: "#06B6D4", icon: "Tag" },
            newSubcategory: { name: "", color: "#06B6D4", icon: "Tag" },
        });
        assert.equal(r.success, true);
    });
});
