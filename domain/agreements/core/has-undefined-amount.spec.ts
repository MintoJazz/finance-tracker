import { describe, expect, it } from "vitest";
import { hasUndefinedAmount } from "./has-undefined-amount";

describe("hasUndefinedAmount", () => {
    it.each([
        ["nada lançado nem previsto", 0, 0, true],
        ["previsto pelo contrato", 0, 12000, false],
        ["já lançado, sem previsto", 2, 0, false],
    ])("%s", (_, movementsCount, expectedAmount, expected) => {
        expect(hasUndefinedAmount({ movementsCount, expectedAmount })).toBe(expected);
    });
});
