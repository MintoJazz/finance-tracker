import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { AgreementContract } from "../models/agreement.schema";
import { planAmountAdjustment, type PlanAmountAdjustmentParams } from "./plan-amount-adjustment";

const today = new Date(2026, 10, 17, 10);
const contract: AgreementContract = {
    balanceId: 7,
    frequency: "MONTHLY",
    interval: 1,
    startsAt: "2026-01-01",
    endsAt: null,
    rules: [{ id: 1, dueDay: 15, dueMonth: null, closingDay: 10, closingMonth: null, effectiveFrom: "2026-01-01" }],
    amountEntries: [{ amount: 100000, effectiveAt: "2026-01-01" }],
};

const plan = (over: Partial<PlanAmountAdjustmentParams> = {}) =>
    planAmountAdjustment({
        contract,
        amount: 150000,
        effective: { effectiveMode: "NOW" },
        today,
        cycleEndOf: () => "2026-12-10",
        ...over,
    });

describe("planAmountAdjustment", () => {
    it("devolve a variação, não o valor absoluto, e grava o instante quando é agora", () => {
        assert.deepEqual(plan(), { effectiveDay: "2026-11-17", effectiveAt: today, delta: 50000 });
        assert.equal(plan({ amount: 60000 }).delta, -40000);
    });

    it("vigência futura vai para o meio-dia local", () => {
        const { effectiveDay, effectiveAt } = plan({ effective: { effectiveMode: "NEXT_CYCLE" } });
        assert.equal(effectiveDay, "2026-12-11");
        assert.equal(effectiveAt.getTime(), new Date(2026, 11, 11, 12).getTime());
    });

    it("recusa valor inválido, igual ao vigente ou com ajuste agendado depois", () => {
        assert.throws(() => plan({ amount: -1 }), /valor válido/);
        assert.throws(() => plan({ amount: 1.5 }), /valor válido/);
        assert.throws(() => plan({ amount: 100000 }), /igual ao valor vigente/);
        const scheduled = { ...contract, amountEntries: [...contract.amountEntries, { amount: 20000, effectiveAt: "2026-12-20" }] };
        assert.throws(() => plan({ contract: scheduled }), /agendado/);
    });
});
