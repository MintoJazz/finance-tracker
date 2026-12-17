import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AggregatedCycleRow } from "@/modules/cycles/application/interfaces/cycle-queries.interface";
import { CycleMapper } from "./cycle-option.mapper";

describe("CycleMapper.toCycleOption", () => {
    it("converte colunas date (meia-noite UTC) sem perder um dia", () => {
        const row = {
            from: new Date("2026-03-01T00:00:00.000Z"),
            to: new Date("2026-03-31T00:00:00.000Z"),
            dueDate: new Date("2026-04-10T00:00:00.000Z"),
            label: "Abril 2026",
            status: "OPEN",
            totalAmount: 100,
            paidAmount: 40,
            remainingAmount: 60,
            isOverdue: false,
        } as AggregatedCycleRow;
        assert.deepEqual(CycleMapper.toCycleOption(row, 7), {
            from: "2026-03-01",
            to: "2026-03-31",
            dueDate: "2026-04-10",
            referenceDate: "2026-03-01",
            label: "Abril 2026",
            status: "OPEN",
            totalAmount: 100,
            paidAmount: 40,
            remainingAmount: 60,
            isOverdue: false,
            balanceId: 7,
            agreementId: 7,
        });
    });
});
