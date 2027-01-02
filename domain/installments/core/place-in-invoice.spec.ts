import { describe, expect, it } from "vitest";
import { placeInInvoice } from "./place-in-invoice";

describe("placeInInvoice", () => {
    it("mantém a data da compra que está na fatura", () => {
        expect(placeInInvoice("2026-12-15", { from: "2026-12-02", to: "2027-01-01" })).toBe("2026-12-15");
    });

    it("leva a compra para o mesmo dia do mês na fatura escolhida, antes ou depois dela", () => {
        expect(placeInInvoice("2026-12-15", { from: "2027-01-02", to: "2027-02-01" })).toBe("2027-01-15");
        expect(placeInInvoice("2026-12-15", { from: "2026-11-02", to: "2026-12-01" })).toBe("2026-11-15");
        expect(placeInInvoice("2026-12-01", { from: "2027-01-02", to: "2027-02-01" })).toBe("2027-02-01");
    });

    it("recua para o dia 28, para duas parcelas não caírem na mesma fatura", () => {
        expect(placeInInvoice("2027-01-31", { from: "2027-01-29", to: "2027-02-28" })).toBe("2027-02-28");
        expect(placeInInvoice("2027-01-31", { from: "2027-01-11", to: "2027-02-10" })).toBe("2027-01-28");
    });

    it("usa o começo de uma fatura curta que não tem o dia", () => {
        expect(placeInInvoice("2027-01-20", { from: "2027-02-02", to: "2027-02-10" })).toBe("2027-02-02");
    });
});
