import { describe, expect, it } from "vitest";
import { PlannerFiltersSchema, PlannerPeriodSchema } from "./planner-search-params.schema";

describe("searchParams do planner", () => {
    it("período incompleto, invertido ou longo demais abre o mês atual", () => {
        const month = { offset: 0, from: undefined, to: undefined };
        expect(PlannerPeriodSchema.parse({ from: "2026-01-01" })).toEqual(month);
        expect(PlannerPeriodSchema.parse({ from: "2026-02-01", to: "2026-01-01" })).toEqual(month);
        expect(PlannerPeriodSchema.parse({ from: "2026-01-01", to: "2027-01-02" })).toEqual(month);
        expect(PlannerPeriodSchema.parse({ from: "2026-01-01", to: "2027-01-01" }).to).toBe("2027-01-01");
    });

    it("valor inválido cai no padrão", () => {
        expect(PlannerFiltersSchema.parse({ offset: "x", type: "y", group: "z", q: " " })).toEqual({ offset: 0 });
    });
});
