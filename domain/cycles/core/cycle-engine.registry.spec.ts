import { describe, expect, it } from "vitest";
import { CycleFrequencySchema } from "@/domain/cycles/models/cycle-primitives.schema";
import { CYCLE_ENGINE_REGISTRY, CycleEngineRegistry } from "./cycle-engine.registry";

describe("CycleEngineRegistry", () => {
    it("tem uma estratégia para cada frequência", () => {
        for (const frequency of CycleFrequencySchema.options) {
            expect(CycleEngineRegistry.getStrategy(frequency)).toBe(CYCLE_ENGINE_REGISTRY[frequency]);
        }
    });

    it("avança pelo intervalo do acordo, e o pontual não se move", () => {
        const anchor = new Date(2026, 0, 15);
        const step = (frequency: "ONCE" | "WEEKLY" | "MONTHLY" | "YEARLY") =>
            CycleEngineRegistry.getStrategy(frequency).stepDate(anchor, 1, 2);

        expect(step("ONCE")).toEqual(anchor);
        expect(step("WEEKLY")).toEqual(new Date(2026, 0, 29));
        expect(step("MONTHLY")).toEqual(new Date(2026, 2, 15));
        expect(step("YEARLY")).toEqual(new Date(2028, 0, 15));
    });
});
