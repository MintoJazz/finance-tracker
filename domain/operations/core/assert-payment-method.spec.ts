import { describe, expect, it } from "vitest";
import { assertPaymentMethod } from "./assert-payment-method";

const account = (isArchived = false) => ({ id: 7, contextId: 100, name: "Conta", isArchived });
const WALLET = { id: 7, kind: "WALLET" as const };
const CARD = { id: 7, kind: "CREDIT" as const };

describe("assertPaymentMethod", () => {
    it("aceita carteira ativa nos dois sentidos e cartão ativo para pagar", () => {
        expect(() => assertPaymentMethod("PAY", WALLET, account())).not.toThrow();
        expect(() => assertPaymentMethod("RECEIVE", WALLET, account())).not.toThrow();
        expect(() => assertPaymentMethod("PAY", CARD, account())).not.toThrow();
    });

    it("recusa receber num cartão", () => {
        expect(() => assertPaymentMethod("RECEIVE", CARD, account())).toThrow(/não pode ser recebida num cartão/);
    });

    it.each([WALLET, CARD])("recusa conta que não existe ou está arquivada: $kind", (method) => {
        expect(() => assertPaymentMethod("PAY", method, null)).toThrow(/não encontrad/);
        expect(() => assertPaymentMethod("PAY", method, account(true))).toThrow(/arquivad/);
    });
});
