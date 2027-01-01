import { describe, expect, it } from "vitest";
import { parseMonthDay } from "./parse-month-day";

describe("parseMonthDay", () => {
    it("aceita de 1 a 31 e esvazia com o campo", () => {
        expect(parseMonthDay("5", null)).toBe(5);
        expect(parseMonthDay("31", 3)).toBe(31);
        expect(parseMonthDay("", 3)).toBeNull();
    });

    it("ignora o que não é um dia do mês", () => {
        expect(parseMonthDay("32", 3)).toBe(3);
        expect(parseMonthDay("0", null)).toBeNull();
        expect(parseMonthDay("3a", 3)).toBe(3);
        expect(parseMonthDay("a", 3)).toBe(3);
    });
});
