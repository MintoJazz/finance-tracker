import { describe, expect, it } from "vitest";
import { toCardInvoiceCycle } from "./card-invoice-cycle";

describe("toCardInvoiceCycle", () => {
    it("projeta a fatura no contrato da lista de ciclos", () => {
        expect(
            toCardInvoiceCycle({
                from: "2026-02-21", to: "2026-03-20", dueDate: "2026-03-28", label: "Março 2026", status: "OPEN",
                totalAmount: 1000, paidAmount: 300, remainingAmount: 700, isOverdue: false,
            }),
        ).toEqual({
            from: "2026-02-21", to: "2026-03-20", dueDate: "2026-03-28", title: "Março 2026", status: "OPEN",
            amount: 1000, paid: 300, transferred: null, remaining: 700, links: [],
        });
    });
});
