import { describe, expect, it } from "vitest";
import { maskDayMonth, parseDayMonth, parseMonthDay } from "./parse-month-day";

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

describe("dia e mês digitados", () => {
    it("põe a barra e ignora o que passa do mês", () => {
        expect(maskDayMonth("05")).toBe("05");
        expect(maskDayMonth("0503")).toBe("05/03");
        expect(maskDayMonth("05/0399")).toBe("05/03");
    });

    it("só vale um dia que existe", () => {
        expect(parseDayMonth("05/03")).toEqual({ day: 5, month: 3 });
        expect(parseDayMonth("29/02")).toEqual({ day: 29, month: 2 });
        expect(["5", "31/04", "00/03", "05/13", "05/0"].map(parseDayMonth)).toEqual([null, null, null, null, null]);
    });
});
