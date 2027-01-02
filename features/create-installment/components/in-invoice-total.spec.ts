import { describe, expect, it } from "vitest";
import { canBeInInvoiceTotal } from "./in-invoice-total";

const options = { accounts: [{ id: 7, name: "Nubank", icon: null, color: null, kind: "CREDIT" as const, subtitle: "", balance: 0, unitemizedInvoices: [{ from: "2026-12-29", to: "2027-01-28", amount: 700 }] }] };
const can = (patch: object = {}) => canBeInInvoiceTotal({ paymentMethod: { id: 7, kind: "CREDIT" }, purchaseDate: "2026-11-10", totalInstallments: 3, ...patch }, options);

describe("canBeInInvoiceTotal", () => {
    it("quando alguma parcela alcança a fatura com valor a detalhar", () => {
        expect(can()).toBe(true);
        expect(can({ purchaseDate: "2026-10-10", totalInstallments: 2 })).toBe(false);
        expect(can({ purchaseDate: "2027-02-10" })).toBe(false);
        expect(can({ purchaseDate: "2027-02-10", firstInvoice: { cardId: 7, from: "2026-12-29", dueDate: "2027-02-05", label: "Fevereiro" } })).toBe(true);
    });

    it("não em outro cartão, carteira ou com o meio desligado", () => {
        expect(can({ paymentMethod: { id: 8, kind: "CREDIT" } })).toBe(false);
        expect(can({ paymentMethod: { id: 7, kind: "WALLET" } })).toBe(false);
        expect(can({ hasPaymentMethod: false })).toBe(false);
    });
});
