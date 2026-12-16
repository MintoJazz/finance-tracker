import { describe, expect, it } from "vitest";
import { getWalletBalanceSign } from "./wallet-balance";

describe("getWalletBalanceSign", () => {
    it.each([
        [1, "positive"],
        [150000, "positive"],
        [0, "zero"],
        [-1, "negative"],
        [-4500, "negative"],
    ] as const)("%i é %s", (amount, sign) => {
        expect(getWalletBalanceSign(amount)).toBe(sign);
    });
});
