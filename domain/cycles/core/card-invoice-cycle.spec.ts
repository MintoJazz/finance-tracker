import { describe, expect, it } from "vitest";
import { toCardInvoiceCycle } from "./card-invoice-cycle";

const row = {
    from: new Date("2026-02-21T00:00:00.000Z"), to: new Date("2026-03-20T00:00:00.000Z"), dueDate: new Date("2026-03-28T00:00:00.000Z"), closingDate: null,
    label: "Março 2026", status: "OPEN" as const, ruleId: 1, movementsCount: 1, isConsolidated: false, recognizedAmount: 1000, transferredAmount: 0,
    totalAmount: 1000, expectedAmount: 0, paidAmount: 300, remainingAmount: 700, settlementDate: null, hasReceipt: false, isOverdue: false,
};

describe("toCardInvoiceCycle", () => {
    it("projeta a fatura no contrato da lista de ciclos, sem perder um dia nas datas do banco", () => {
        expect(toCardInvoiceCycle(row)).toEqual({
            from: "2026-02-21", to: "2026-03-20", dueDate: "2026-03-28", title: "Março 2026",
            subtitle: "21/02/2026 a 20/03/2026", agreement: null, direction: "DEBIT", status: "OPEN",
            amount: 1000, paid: 300, transferred: null, remaining: 700, links: [],
        });
    });
});
