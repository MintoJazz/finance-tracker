import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dateStepSchema } from "./description-date.step";

const REFUSAL = "Sem data futura.";

const errorsOf = (refusal: string | null, dueDate: string) => dateStepSchema(refusal).safeParse({ base: { dueDate } }).error?.issues.map(({ path, message }) => [path.join("."), message]) ?? [];

describe("data da operação: data futura", () => {
    // Já é dia 31 em UTC, mas ainda é dia 30 para quem está em UTC-3: vale o dia local.
    beforeEach(() => void vi.useFakeTimers({ now: new Date(2026, 11, 30, 22) }));
    afterEach(() => void vi.useRealTimers());

    it("com a recusa, só vai até hoje", () => {
        expect(errorsOf(REFUSAL, "2026-12-31")).toEqual([["base.dueDate", REFUSAL]]);
        expect(errorsOf(REFUSAL, "2026-12-30")).toEqual([]);
        expect(errorsOf(REFUSAL, "2026-01-05")).toEqual([]);
    });

    it("sem a recusa, a operação comum aceita data futura", () => {
        expect(errorsOf(null, "2027-03-10")).toEqual([]);
    });
});
