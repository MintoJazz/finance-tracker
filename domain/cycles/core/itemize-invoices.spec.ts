import { describe, expect, it } from "vitest";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import { planItemization, toAdjustedInvoices, type AdjustedInvoice } from "./itemize-invoices";

const CARD = 7;
const adjustment = (id: number, competenceDate: string, debt: number): LiveEntry => ({ id, type: "ADJUSTMENT", competenceDate, movements: [{ balanceId: CARD, amount: -debt }] });
/** Faturas de mês cheio. */
const monthOf = (date: string) => ({ from: `${date.slice(0, 7)}-01`, to: `${date.slice(0, 7)}-28` });

describe("toAdjustedInvoices", () => {
    it("junta os ajustes de cada fatura e deixa de fora os que só diminuem o total", () => {
        const entries = [adjustment(1, "2026-12-10", 700), adjustment(2, "2026-12-20", 100), adjustment(3, "2027-01-05", -50)];
        expect(toAdjustedInvoices(CARD, entries, monthOf)).toEqual([{ from: "2026-12-01", to: "2026-12-28", amount: 800, adjustmentIds: [1, 2] }]);
    });

    it("ignora a data sem fatura", () => {
        expect(toAdjustedInvoices(CARD, [adjustment(1, "2026-12-10", 700)], () => null)).toEqual([]);
    });
});

describe("planItemization", () => {
    const december: AdjustedInvoice = { from: "2026-12-01", to: "2026-12-28", amount: 700, adjustmentIds: [1] };
    const january: AdjustedInvoice = { from: "2027-01-01", to: "2027-01-28", amount: 300, adjustmentIds: [2] };

    it("tira o valor da fatura da compra, até zerar", () => {
        expect(planItemization([december, january], [{ day: "2026-12-28", amount: 200 }])).toEqual([{ invoice: december, left: 500 }]);
        expect(planItemization([december], [{ day: "2026-12-01", amount: 700 }])).toEqual([{ invoice: december, left: 0 }]);
    });

    it("cada parcela sai da sua fatura, e a de uma fatura sem valor definido não tira nada", () => {
        const parts = ["2026-12-10", "2027-01-10", "2027-02-10"].map((day) => ({ day, amount: 300 }));
        expect(planItemization([december, january], parts)).toEqual([{ invoice: december, left: 400 }, { invoice: january, left: 0 }]);
    });

    it("recusa o que não cabe e a compra em fatura sem valor a detalhar", () => {
        expect(() => planItemization([december], [{ day: "2026-12-10", amount: 701 }])).toThrow(/só tem/);
        expect(() => planItemization([december], [{ day: "2027-01-10", amount: 1 }])).toThrow(/não tem valor não detalhado/);
    });
});
