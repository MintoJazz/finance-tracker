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

describe("categoria mês a mês", () => {
    const empty = { categoryId: null, newCategory: null, subcategoryId: null, newSubcategory: null };
    const monthly = { ...base, paymentMethod: null };

    it("sem cartão pode ficar para o pagamento; no cartão é exigida, mesmo com a opção desligada", () => {
        assert.equal(firstMessage({ ...monthly, ...empty }), null);
        assert.equal(firstMessage({ ...base, paymentMethod: { id: 2, kind: "WALLET" }, ...empty }), null);
        assert.equal(firstMessage({ ...base, ...empty }), "Selecione ou crie uma subcategoria");
        assert.equal(firstMessage({ ...base, ...empty, hasCategory: false }), "Selecione ou crie uma subcategoria");
        assert.equal(InstallmentFormSchema.parse({ ...base, hasCategory: false }).subcategoryId, 11);
    });

    it("escolhida pela metade é apontada", () => {
        assert.equal(firstMessage({ ...monthly, ...empty, categoryId: 1 }), "Selecione ou crie uma subcategoria");
        assert.equal(InstallmentMainStepSchema.safeParse({ ...monthly, ...empty, categoryId: 1 }).success, false);
        assert.equal(InstallmentMainStepSchema.safeParse({ ...monthly, ...empty }).success, true);
    });

    it("com a opção desligada no celular, o que foi escolhido antes não vale", () => {
        assert.equal(InstallmentFormSchema.parse({ ...monthly, hasCategory: false }).subcategoryId, null);
    });
});

it("cada parcela precisa de pelo menos um centavo", () => {
    assert.match(firstMessage({ ...base, totalAmount: 11 }) ?? "", /um centavo/);
    assert.equal(firstMessage({ ...base, totalAmount: 12 }), null);
});

describe("opção do meio de pagamento no celular", () => {
    const off = { ...base, hasPaymentMethod: false };

    it("desligada, o cartão escolhido antes não vale, nem a exigência de categoria", () => {
        assert.equal(InstallmentFormSchema.parse(off).paymentMethod, null);
        assert.equal(firstMessage({ ...off, hasCategory: false, categoryId: null, subcategoryId: null }), null);
        assert.equal(InstallmentFormSchema.parse({ ...off, hasCategory: false }).subcategoryId, null);
    });

    it("ligada, exige a escolha", () => {
        assert.match(firstMessage({ ...base, hasPaymentMethod: true, paymentMethod: null }) ?? "", /Escolha o meio de pagamento/);
        assert.equal(firstMessage({ ...base, hasPaymentMethod: true }), null);
    });
});

describe("valor da parcela e fatura", () => {
    const byParcel = { ...base, amountMode: "INSTALLMENT_AMOUNT" as const };

    it("só o valor do modo escolhido é exigido, e o erro fica no campo dele", () => {
        assert.equal(firstMessage({ ...byParcel, totalAmount: 0, installmentAmount: 1_000 }), null);
        const pathOf = (data: unknown) => InstallmentFormSchema.safeParse(data).error?.issues[0].path[0];
        assert.equal(pathOf({ ...byParcel, installmentAmount: 0 }), "installmentAmount");
        assert.equal(pathOf({ ...base, totalAmount: 0, installmentAmount: 1_000 }), "totalAmount");
    });

    it("a fatura escolhida chega inteira ao servidor", () => {
        const firstInvoice = { cardId: 1, from: "2026-12-02", dueDate: "2027-01-09", label: "Janeiro 2027" };
        assert.deepEqual(InstallmentFormSchema.parse({ ...base, firstInvoice }).firstInvoice, firstInvoice);
    });
});

describe("InstallmentMainStepSchema", () => {
    const draft = (name: string) => ({ name, color: "#06B6D4", icon: "Tag" });
    const issuesOf = (names: [string, string]) =>
        InstallmentMainStepSchema.safeParse({ ...base, categoryId: null, subcategoryId: null, newCategory: draft(names[0]), newSubcategory: draft(names[1]) }).error?.issues.map(({ path }) => path[0]) ?? [];

    it("os nomes do que se cria são digitados ali, e o que falta é apontado no campo", () => {
        assert.deepEqual(issuesOf(["Casa", "Reforma"]), []);
        assert.deepEqual(issuesOf(["Casa", ""]), ["subcategoryId"]);
    });
});
