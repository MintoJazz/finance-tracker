import assert from "node:assert/strict";
import { describe, it } from "vitest";
import {
    syncAfterCountChange,
    syncAfterTotalChange,
    syncAfterUnitChange,
    type InstallmentValuesDraft,
} from "./installment-values-sync";

const base = { consolidatedInstallments: 2, consolidatedAmount: 20000 };
const draft: InstallmentValuesDraft = { totalInstallments: 6, editMode: "INSTALLMENT_AMOUNT", installmentAmount: 10000, totalAmount: 60000 };

describe("installment-values-sync", () => {
    it("quantidade no modo parcela recalcula o total", () => {
        const next = syncAfterCountChange(base, { ...draft, totalInstallments: 8 });
        assert.equal(next.totalAmount, 20000 + 6 * 10000);
        assert.equal(next.installmentAmount, 10000);
    });

    it("quantidade no modo total recalcula a parcela, nunca abaixo de 1 centavo", () => {
        const next = syncAfterCountChange(base, { ...draft, editMode: "TOTAL_AMOUNT", totalInstallments: 8 });
        assert.equal(next.installmentAmount, Math.floor(40000 / 6));
        const tiny = syncAfterCountChange(base, { ...draft, editMode: "TOTAL_AMOUNT", totalAmount: 20000, totalInstallments: 8 });
        assert.equal(tiny.installmentAmount, 1);
    });

    it("sem parcela em aberto, o modo total mantém a parcela", () => {
        const next = syncAfterCountChange(base, { ...draft, editMode: "TOTAL_AMOUNT", totalInstallments: 2 });
        assert.equal(next.installmentAmount, 10000);
    });

    it("parcela digitada recalcula o total e passa ao modo parcela", () => {
        const next = syncAfterUnitChange(base, { ...draft, editMode: "TOTAL_AMOUNT" }, 5000);
        assert.deepEqual(next, { totalInstallments: 6, editMode: "INSTALLMENT_AMOUNT", installmentAmount: 5000, totalAmount: 20000 + 4 * 5000 });
    });

    it("total digitado recalcula a parcela e passa ao modo total", () => {
        const next = syncAfterTotalChange(base, draft, 100000);
        assert.deepEqual(next, { totalInstallments: 6, editMode: "TOTAL_AMOUNT", installmentAmount: 20000, totalAmount: 100000 });
    });
});
