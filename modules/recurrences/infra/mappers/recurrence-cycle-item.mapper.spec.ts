import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AggregatedCycleRow } from "@/modules/cycles/application/interfaces/cycle-queries.interface";
import { RecurrenceCycleItemMapper } from "./recurrence-cycle-item.mapper";

const row = (overrides: Partial<AggregatedCycleRow> = {}): AggregatedCycleRow => ({
    // Como chegam do Postgres: meia-noite UTC.
    from: new Date("2026-01-01T00:00:00Z"),
    to: new Date("2026-01-31T00:00:00Z"),
    dueDate: new Date("2026-01-12T00:00:00Z"),
    closingDate: null,
    label: "Janeiro 2026",
    ruleId: 1,
    movementsCount: 1,
    isConsolidated: true,
    recognizedAmount: 12990,
    paidAmount: 5000,
    transferredAmount: 0,
    remainingAmount: 7990,
    totalAmount: 12990,
    settlementDate: null,
    hasReceipt: false,
    isOverdue: false,
    status: "PARTIAL",
    ...overrides,
});

describe("RecurrenceCycleItemMapper", () => {
    it("projeta o ciclo no contrato canônico, com datas civis sem deslocar o dia", () => {
        assert.deepEqual(RecurrenceCycleItemMapper.toListItem(row()), {
            from: "2026-01-01",
            to: "2026-01-31",
            dueDate: "2026-01-12",
            title: "Janeiro 2026",
            status: "PARTIAL",
            amount: 12990,
            paid: 5000,
            transferred: null,
            remaining: 7990,
            related: null,
        });
    });

    it("mantém a situação resolvida pela agregação", () => {
        assert.equal(RecurrenceCycleItemMapper.toListItem(row({ status: "OVERDUE" })).status, "OVERDUE");
    });

    it("conta a pagar/receber não transfere dívida nem tem ciclo relacionado", () => {
        const item = RecurrenceCycleItemMapper.toListItem(row({ transferredAmount: 300 }));
        assert.equal(item.transferred, null);
        assert.equal(item.related, null);
    });
});
