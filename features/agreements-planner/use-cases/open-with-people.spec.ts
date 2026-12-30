import { describe, expect, it } from "vitest";
import { sumOpenWithPeople } from "./open-with-people";

const BRUNO = 2;
const EDUARDA = 5;

const charge = (id: number, type: "PAYABLE" | "RECEIVABLE" | "CREDIT", partyId: number | null = BRUNO) => ({ id, type, partyId });
const sums = (values: Record<number, number>) => new Map(Object.entries(values).map(([id, value]) => [Number(id), value]));

describe("sumOpenWithPeople", () => {
    it("soma todas as cobranças de cada pessoa, sem as contas do próprio espaço", () => {
        const charges = [charge(10, "PAYABLE"), charge(11, "PAYABLE"), charge(12, "PAYABLE", EDUARDA), charge(13, "PAYABLE", null), charge(14, "CREDIT", null)];
        expect(sumOpenWithPeople(charges, sums({ 10: -10_000, 11: -7_000, 12: -500, 13: -900, 14: -800 }))).toEqual([
            { partyId: BRUNO, type: "PAYABLE", open: 17_000 },
            { partyId: EDUARDA, type: "PAYABLE", open: 500 },
        ]);
    });

    it("os dois sentidos ficam separados", () => {
        expect(sumOpenWithPeople([charge(10, "PAYABLE"), charge(11, "RECEIVABLE")], sums({ 10: -10_000, 11: 4_000 }))).toEqual([
            { partyId: BRUNO, type: "PAYABLE", open: 10_000 },
            { partyId: BRUNO, type: "RECEIVABLE", open: 4_000 },
        ]);
    });

    it("cobrança paga a mais não abate as outras", () => {
        expect(sumOpenWithPeople([charge(10, "PAYABLE"), charge(11, "PAYABLE")], sums({ 10: 300, 11: -1_000 }))).toEqual([
            { partyId: BRUNO, type: "PAYABLE", open: 1_000 },
        ]);
    });
});
