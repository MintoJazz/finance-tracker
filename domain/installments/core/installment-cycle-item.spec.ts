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
    settledAmount: 0, contractAmount: null,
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

    it.each([
        ["sem pagamento", 0, false, "2026-02-10", "PENDING", 1000],
        ["paga em parte", 400, false, "2026-02-10", "PARTIAL", 600],
        ["paga em parte e vencida", 400, false, "2026-02-11", "OVERDUE", 600],
        ["paga por inteiro, mesmo depois do vencimento", 1000, true, "2026-03-01", "PAID", 0],
    ] as const)("fora do cartão, %s", (_, settledAmount, isPaid, today, status, remaining) => {
        const cycle = toInstallmentCycle({ ...parcel, card: null, settledAmount, isPaid }, 1, 1, today);

        assert.deepEqual([cycle.status, cycle.amount, cycle.paid, cycle.remaining], [status, 1000, settledAmount, remaining]);
    });
});
