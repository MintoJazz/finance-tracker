import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { CycleDetailOutput } from "@/modules/cycles/application/use-cases/get-cycle-detail.usecase";
import { CycleDetailSchema } from "@/modules/cycles/models/cycle-detail.schema";
import { mapCycleDetailOutputToCycleDetail } from "./cycle-detail.mapper";

const output = (balanceType: CycleDetailOutput["balance"]["balanceType"]): CycleDetailOutput => ({
    balance: { id: 7, name: "Conta", balanceType, frequency: "MONTHLY", interval: 1 },
    cycle: {
        range: { from: "2026-03-01", to: "2026-03-31" },
        label: "Abril 2026",
        dueDate: "2026-04-10",
        closingDate: "2026-03-31",
        settlementDate: null,
        status: "PARTIAL",
        isConsolidated: false,
        isOverdue: false,
        isBridgeCycle: false,
        hasReceipt: false,
        movementsCount: 2,
        amounts: { total: 100, recognized: 100, paid: 40, transferred: 0, remaining: 60 },
    },
    rule: { id: 1, effectiveFrom: "2026-01-01", dueDay: 10, dueMonth: null, closingDay: null, closingMonth: null },
    navigation: { prev: null, next: { from: "2026-04-01", to: "2026-04-30" } },
});

describe("mapCycleDetailOutputToCycleDetail", () => {
    it("achata a saída no contrato do detalhe", () => {
        const detail = mapCycleDetailOutputToCycleDetail(output("CREDIT"));
        assert.ok(CycleDetailSchema.safeParse(detail).success);
        assert.equal(detail.totalAmount, 100);
        assert.equal(detail.remainingAmount, 60);
        assert.deepEqual(detail.source, { balanceId: 7, kind: "CARD", name: "Conta" });
        assert.deepEqual(detail.rule, { label: "Vencimento dia 10", effectiveFrom: "2026-01-01" });
        assert.equal(detail.prev, null);
    });

    it("conta que não é cartão é contrato, e tipo fora do contrato fica sem balanceType", () => {
        const detail = mapCycleDetailOutputToCycleDetail(output("INSTALLMENT"));
        assert.equal(detail.source.kind, "CONTRACT");
        assert.equal(detail.balanceType, undefined);
    });
});
