import { describe, expect, it } from "vitest";
import { resolveMonthHorizon } from "./resolve-month-horizon";

const today = new Date(2026, 11, 31, 15);

describe("resolveMonthHorizon", () => {
    it("abre o mês atual inteiro", () => {
        expect(resolveMonthHorizon({ filters: {}, today })).toEqual({
            from: "2026-12-01",
            to: "2026-12-31",
            horizon: {
                label: "Dezembro 2026", offset: 0, prevOffset: -1, nextOffset: 1,
                canPrev: true, canNext: true, hasPagination: true,
            },
        });
    });

    it("navega por meses sem pular os mais curtos", () => {
        expect(resolveMonthHorizon({ filters: { offset: 2 }, today })).toMatchObject({
            from: "2027-02-01", to: "2027-02-28", horizon: { label: "Fevereiro 2027", prevOffset: 1, nextOffset: 3 },
        });
    });

    it("período próprio vence o mês e volta para o atual ao navegar", () => {
        expect(resolveMonthHorizon({ filters: { offset: 3, from: "2026-01-10", to: "2026-02-05" }, today })).toMatchObject({
            from: "2026-01-10",
            to: "2026-02-05",
            horizon: { label: "10/01/2026 – 05/02/2026", offset: 0, prevOffset: -1, nextOffset: 1, isCustom: true },
        });
    });
});
