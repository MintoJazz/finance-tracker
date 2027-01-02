import { describe, expect, it } from "vitest";
import { resolveTotalAmount, switchAmountMode } from "./installment-amount-mode";

describe("valor digitado do parcelamento", () => {
    it("pelo valor da parcela, o total é ela vezes a quantidade; sem modo, vale o total", () => {
        expect(resolveTotalAmount({ amountMode: "INSTALLMENT_AMOUNT", installmentAmount: 3_333, totalAmount: 1, totalInstallments: 3 })).toBe(9_999);
        expect(resolveTotalAmount({ totalAmount: 10_000, totalInstallments: 3 })).toBe(10_000);
        expect(resolveTotalAmount({ amountMode: "INSTALLMENT_AMOUNT", totalInstallments: 3 })).toBe(0);
    });

    it("ir e voltar sem digitar mantém o total", () => {
        const input = { amountMode: "TOTAL_AMOUNT" as const, totalAmount: 10_000, installmentAmount: 0, totalInstallments: 3 };
        const byParcel = switchAmountMode(input, "INSTALLMENT_AMOUNT");
        expect(byParcel).toEqual({ amountMode: "INSTALLMENT_AMOUNT", totalAmount: 10_000, installmentAmount: 3_333 });
        expect(switchAmountMode({ ...byParcel, totalInstallments: 3 }, "TOTAL_AMOUNT").totalAmount).toBe(10_000);
    });

    it("voltar ao total depois de digitar a parcela usa o valor novo", () => {
        expect(switchAmountMode({ amountMode: "INSTALLMENT_AMOUNT", totalAmount: 10_000, installmentAmount: 5_000, totalInstallments: 3 }, "TOTAL_AMOUNT").totalAmount).toBe(15_000);
    });
});
