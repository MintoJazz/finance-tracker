import { describe, expect, it } from "vitest";
import {
    getInstallmentProgress,
    installmentTypeFor,
    getInstallmentStatus,
    getOpenInstallmentsCount,
    getRemainingAmount,
    getRemainingInstallments,
    isFullyConsolidated,
    isInstallmentPaid,
    resolveInstallmentType,
} from "./installment-status";

const base = { totalInstallments: 4, paidInstallments: 1, consolidatedInstallments: 2, isOverdue: false };

describe("situação do parcelamento", () => {
    it("tipo vem do cartão", () => {
        expect(resolveInstallmentType(7)).toBe("INVOICE");
        expect(resolveInstallmentType(null)).toBe("MONTHLY");
        expect(resolveInstallmentType(undefined)).toBe("MONTHLY");
    });

    it("atraso vence quitado; sem parcelas não é quitado", () => {
        expect(getInstallmentStatus(base)).toBe("ACTIVE");
        expect(getInstallmentStatus({ ...base, paidInstallments: 4 })).toBe("PAID");
        expect(getInstallmentStatus({ ...base, paidInstallments: 4, isOverdue: true })).toBe("OVERDUE");
        expect(isInstallmentPaid({ totalInstallments: 0, paidInstallments: 0 })).toBe(false);
    });

    it("restantes, em aberto e progresso nunca saem da faixa", () => {
        expect(getRemainingInstallments(base)).toBe(3);
        expect(getOpenInstallmentsCount(base)).toBe(2);
        expect(isFullyConsolidated({ ...base, consolidatedInstallments: 4 })).toBe(true);
        expect(getRemainingAmount({ totalAmount: 1000, paidAmount: 1200 })).toBe(0);
        expect(getInstallmentProgress(base)).toBe(25);
        expect(getInstallmentProgress({ totalInstallments: 0, paidInstallments: 0 })).toBe(0);
    });
});

describe("installmentTypeFor", () => {
    it("só o cartão põe as parcelas na fatura", () => {
        expect(installmentTypeFor({ kind: "CREDIT" })).toBe("INVOICE");
        expect(installmentTypeFor({ kind: "WALLET" })).toBe("MONTHLY");
        expect(installmentTypeFor(null)).toBe("MONTHLY");
    });
});
