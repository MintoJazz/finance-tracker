import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { z } from "zod";
import { detailsSteps } from "./details.step";
import { identitySteps } from "./identity.step";

const REFUSAL = "Sem data futura.";

/** Os erros do passo que pede a data, com a data escolhida. */
function errorsOf(viewport: "desktop" | "mobile", withDescription: boolean, refusal: string | null, dueDate: string) {
    const steps = viewport === "desktop" ? identitySteps({ categories: [], subcategories: [] }, async () => ({ success: true, data: [] }), withDescription, refusal).slice(0, 1) : detailsSteps(withDescription, refusal);
    const { schema } = steps.at(-1) as unknown as { schema: z.ZodType };
    const result = schema.safeParse({ base: { dueDate, description: "Mercado" }, categoryId: 1, subcategoryId: 2 });
    return result.success ? [] : result.error.issues.map(({ path, message }) => [path.join("."), message]);
}

describe("passo da data: data futura", () => {
    // Já é dia 31 em UTC, mas ainda é dia 30 para quem está em UTC-3: vale o dia local.
    beforeEach(() => void vi.useFakeTimers({ now: new Date(2026, 11, 30, 22) }));
    afterEach(() => void vi.useRealTimers());

    it.each([
        ["desktop", false],
        ["desktop", true],
        ["mobile", false],
        ["mobile", true],
    ] as const)("com a recusa, só vai até hoje (%s, com descrição: %s)", (viewport, withDescription) => {
        expect(errorsOf(viewport, withDescription, REFUSAL, "2026-12-31")).toEqual([["base.dueDate", REFUSAL]]);
        expect(errorsOf(viewport, withDescription, REFUSAL, "2026-12-30")).toEqual([]);
        expect(errorsOf(viewport, withDescription, REFUSAL, "2026-01-05")).toEqual([]);
    });

    it.each(["desktop", "mobile"] as const)("sem a recusa, a operação comum aceita data futura (%s)", (viewport) => {
        expect(errorsOf(viewport, true, null, "2027-03-10")).toEqual([]);
    });
});
