import { describe, expect, it } from "vitest";
import { toPaymentMethod } from "./payment-method";

const account = (overrides = {}) => ({ id: 7, contextId: 100, name: "Nubank", balanceType: "CREDIT", appearance: { icon: "CreditCard", color: "#820AD1" }, ...overrides });

describe("toPaymentMethod", () => {
    it("carteira e cartão do espaço são meio de pagamento", () => {
        expect(toPaymentMethod(100, account())).toEqual({ id: 7, name: "Nubank", icon: "CreditCard", color: "#820AD1", kind: "CREDIT" });
        expect(toPaymentMethod(100, account({ balanceType: "WALLET", appearance: null }))).toMatchObject({ kind: "WALLET", icon: null, color: null });
    });

    it("sem regra, com outro tipo de conta ou com conta de outro espaço, não há meio de pagamento", () => {
        expect(toPaymentMethod(100, null)).toBeNull();
        expect(toPaymentMethod(100, account({ balanceType: "RECEIVABLE" }))).toBeNull();
        expect(toPaymentMethod(100, account({ contextId: 200 }))).toBeNull();
    });
});
