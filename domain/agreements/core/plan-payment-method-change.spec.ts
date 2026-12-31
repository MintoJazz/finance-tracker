import { describe, expect, it } from "vitest";
import { planPaymentMethodChange } from "./plan-payment-method-change";

const WALLET = { id: 8, kind: "WALLET" as const };
const CARD = { id: 7, kind: "CREDIT" as const };
const byWallet = { destinationBalanceId: 8, destinationType: "WALLET" as const };
const byCharge = { destinationBalanceId: 50, destinationType: "PAYABLE" as const };

describe("planPaymentMethodChange", () => {
    it("define o primeiro meio e troca o que existe", () => {
        expect(planPaymentMethodChange(null, CARD)).toEqual({ type: "SET", method: CARD });
        expect(planPaymentMethodChange(byWallet, CARD)).toEqual({ type: "SET", method: CARD });
    });

    it("mantém sem o campo, com o mesmo meio ou sem nada para tirar", () => {
        expect(planPaymentMethodChange(byWallet, undefined)).toEqual({ type: "KEEP" });
        expect(planPaymentMethodChange(byWallet, WALLET)).toEqual({ type: "KEEP" });
        expect(planPaymentMethodChange(null, null)).toEqual({ type: "KEEP" });
    });

    it("null tira o meio", () => {
        expect(planPaymentMethodChange(byWallet, null)).toEqual({ type: "REMOVE" });
    });

    it("não mexe num acordo que se paga por uma cobrança", () => {
        expect(planPaymentMethodChange(byCharge, null)).toEqual({ type: "KEEP" });
        expect(() => planPaymentMethodChange(byCharge, WALLET)).toThrow(/cobrança/);
    });
});
