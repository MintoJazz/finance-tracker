import { describe, expect, it } from "vitest";
import type { AggregatedCycleRow } from "@/domain/cycles/models/aggregated-cycle-row.schema";
import { toRecurrenceCycleItem } from "./recurrence-cycle-item";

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

describe("toRecurrenceCycleItem", () => {
    it("projeta o ciclo no contrato canônico, com datas civis sem deslocar o dia", () => {
        expect(toRecurrenceCycleItem(row())).toEqual({
            from: "2026-01-01",
            to: "2026-01-31",
            dueDate: "2026-01-12",
            title: "Janeiro 2026",
            status: "PARTIAL",
            amount: 12990,
            paid: 5000,
            transferred: null,
            remaining: 7990,
            links: [],
        });
    });

    it("mantém a situação resolvida pela agregação", () => {
        expect(toRecurrenceCycleItem(row({ status: "OVERDUE" })).status).toBe("OVERDUE");
    });

    it("conta a pagar/receber não transfere dívida nem tem ciclo relacionado", () => {
        const item = toRecurrenceCycleItem(row({ transferredAmount: 300 }));
        expect(item.transferred).toBeNull();
        expect(item.links).toEqual([]);
    });
});
