import { describe, expect, it } from "vitest";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { locateDefaultInvoice } from "./locate-default-invoice";

const invoice = (from: string, to: string): CycleListItem => ({
    from, to, dueDate: to, title: from, subtitle: null, agreement: null, direction: "DEBIT", status: "PROJECTED", amount: 0, paid: 0, transferred: null, remaining: 0, links: [],
});

const of2026 = [invoice("2026-04-01", "2026-04-25"), invoice("2026-11-26", "2026-12-25")];
const of2027 = [invoice("2026-12-26", "2027-01-25"), invoice("2027-01-26", "2027-02-25")];
const base = { dateYear: 2026, nextYearChecked: false };

describe("locateDefaultInvoice", () => {
    it("escolhe a fatura da data no ano dela", () => {
        expect(locateDefaultInvoice({ ...base, items: of2026, date: "2026-12-25", year: 2026 })).toEqual({ kind: "choose", invoice: of2026[1] });
    });

    it("compra depois da última fatura do ano: abre o ano seguinte em vez de escolher a primeira (BUG-009)", () => {
        expect(locateDefaultInvoice({ ...base, items: of2026, date: "2026-12-26", year: 2026 })).toEqual({ kind: "open-year", year: 2027, nextYearChecked: false });
    });

    it("no ano seguinte, escolhe a fatura que contém a data", () => {
        expect(locateDefaultInvoice({ ...base, items: of2027, date: "2026-12-26", year: 2027 })).toEqual({ kind: "choose", invoice: of2027[0] });
    });

    it("ano da data sem fatura nenhuma (cartão novo): também abre o seguinte", () => {
        expect(locateDefaultInvoice({ ...base, items: [], date: "2026-12-26", year: 2026 })).toMatchObject({ kind: "open-year", year: 2027 });
    });

    it("sem fatura para a data em nenhum dos dois anos: volta e usa a escolha padrão, sem repetir", () => {
        const back = locateDefaultInvoice({ ...base, items: [], date: "2026-12-26", year: 2027 });
        expect(back).toEqual({ kind: "open-year", year: 2026, nextYearChecked: true });
        expect(locateDefaultInvoice({ ...base, items: of2026, date: "2026-12-26", year: 2026, nextYearChecked: true })).toEqual({ kind: "choose", invoice: of2026[0] });
    });

    it("em outro ano, vai para o ano da data", () => {
        expect(locateDefaultInvoice({ ...base, items: of2026, date: "2026-12-26", year: 2024 })).toMatchObject({ kind: "open-year", year: 2026 });
    });

    it("sem data, usa a escolha padrão do ano", () => {
        expect(locateDefaultInvoice({ ...base, items: of2026, date: null, year: 2026 })).toEqual({ kind: "choose", invoice: of2026[0] });
    });
});
