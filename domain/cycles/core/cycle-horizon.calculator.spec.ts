import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { toCivilString } from "@/lib/civil-date";
import { CycleHorizonCalculator, type CalculateHorizonParams } from "./cycle-horizon.calculator";

const today = new Date(2026, 4, 15);
const horizon = (params: Partial<CalculateHorizonParams>) => {
    const { from, to } = CycleHorizonCalculator.calculate({ frequency: "MONTHLY", today, ...params });
    return [toCivilString(from), toCivilString(to)];
};

describe("CycleHorizonCalculator", () => {
    it("ano civil deslocado pelo offset", () => {
        assert.deepEqual(horizon({}), ["2026-01-01", "2026-12-31"]);
        assert.deepEqual(horizon({ offset: -1 }), ["2025-01-01", "2025-12-31"]);
    });

    it("anual: blocos de dez anos", () => {
        assert.deepEqual(horizon({ frequency: "YEARLY", offset: 1 }), ["2036-01-01", "2045-12-31"]);
    });

    it("trimestre e janela deslizante", () => {
        assert.deepEqual(horizon({ mode: "CALENDAR_QUARTER" }), ["2026-04-01", "2026-06-30"]);
        assert.deepEqual(horizon({ mode: "ROLLING" }), ["2026-03-01", "2027-02-28"]);
    });
});
