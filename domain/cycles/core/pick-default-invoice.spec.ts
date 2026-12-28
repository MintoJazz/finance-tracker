import { describe, expect, it } from "vitest";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { pickDefaultInvoice } from "./pick-default-invoice";

const invoice = (from: string, to: string, status: CycleListItem["status"] = "PAID"): CycleListItem => ({
    from, to, dueDate: to, title: from, subtitle: null, agreement: null, direction: "DEBIT", status, amount: 0, paid: 0, transferred: null, remaining: 0, links: [],
});

const items = [invoice("2026-01-21", "2026-02-20"), invoice("2026-02-21", "2026-03-20", "OPEN"), invoice("2026-03-21", "2026-04-20", "PROJECTED")];

describe("pickDefaultInvoice", () => {
    it("escolhe a fatura que contém a data", () => {
        expect(pickDefaultInvoice(items, "2026-01-30")).toBe(items[0]);
    });

    it("os limites da fatura fazem parte dela", () => {
        expect(pickDefaultInvoice(items, "2026-02-21")).toBe(items[1]);
        expect(pickDefaultInvoice(items, "2026-03-20")).toBe(items[1]);
    });

    it("sem fatura que contenha a data, escolhe a primeira aberta", () => {
        expect(pickDefaultInvoice(items, "2030-01-01")).toBe(items[1]);
    });

    it("sem data, escolhe a primeira aberta", () => {
        expect(pickDefaultInvoice(items, null)).toBe(items[1]);
    });

    it("sem aberta, escolhe a primeira", () => {
        const closed = [invoice("2026-01-21", "2026-02-20"), invoice("2026-02-21", "2026-03-20")];
        expect(pickDefaultInvoice(closed, "2030-01-01")).toBe(closed[0]);
    });

    it("lista vazia: nenhuma", () => {
        expect(pickDefaultInvoice([], "2026-01-01")).toBeNull();
    });
});
