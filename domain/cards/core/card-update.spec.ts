import { describe, expect, it } from "vitest";
import { DomainError } from "@/lib/domain-error";
import { planCardUpdate } from "./card-update";

const current = { limit: 100000, closingDay: 3, dueDay: 10, hasScheduledLimit: false };
const change = { name: "Nubank", limit: 100000, closingDay: 3, dueDay: 10 };

describe("planCardUpdate", () => {
    it("sem mudança de limite e de dias, grava só o nome", () => {
        expect(planCardUpdate(current, change)).toEqual({ name: "Nubank", limitDelta: 0, rule: null });
    });

    it("grava a diferença de limite e os novos dias", () => {
        expect(planCardUpdate(current, { ...change, limit: 90000, dueDay: 12 })).toEqual({
            name: "Nubank",
            limitDelta: -10000,
            rule: { closingDay: 3, dueDay: 12 },
        });
    });

    it("recusa trocar o limite com ajuste agendado", () => {
        const scheduled = { ...current, hasScheduledLimit: true };
        expect(() => planCardUpdate(scheduled, { ...change, limit: 120000 })).toThrow(DomainError);
        expect(planCardUpdate(scheduled, { ...change, dueDay: 12 }).limitDelta).toBe(0);
    });
});
