import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { toInstallmentCycle, type InstallmentParcel } from "./installment-cycle-item";

const parcel: InstallmentParcel = {
    accrualEntryId: 1,
    transferEntryId: 2,
    cardId: 3,
    refDate: "2026-01-31",
    amount: 1000,
    isPaid: false,
    isConsolidated: false,
    dueDate: "2026-02-10",
    windowFrom: "2026-01-04",
    windowTo: "2026-02-03",
    settledAmount: 0,
    card: { id: 3, name: "Cartão", icon: null, color: null },
};

describe("toInstallmentCycle", () => {
    it("o período é o mês de referência da parcela", () => {
        const cycle = toInstallmentCycle(parcel, 2, 3, "2026-01-01");

        assert.deepEqual([cycle.from, cycle.to, cycle.title, cycle.subtitle, cycle.direction],
            ["2026-01-01", "2026-01-31", "Parcela 2 de 3", "01/01/2026 a 31/01/2026", "DEBIT"]);
    });

    it("em fatura, atrasada só depois do vencimento; paga vence a data", () => {
        assert.equal(toInstallmentCycle(parcel, 1, 1, "2026-02-10").status, "TRANSFERRED");
        assert.equal(toInstallmentCycle(parcel, 1, 1, "2026-02-11").status, "OVERDUE");
        assert.equal(toInstallmentCycle({ ...parcel, isPaid: true }, 1, 1, "2026-03-01").status, "PAID");
    });
});
