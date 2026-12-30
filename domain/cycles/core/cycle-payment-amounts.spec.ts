import { describe, expect, it } from "vitest";
import { changeBillTotal, paymentAmountsRefusal, resolvePaymentState } from "./cycle-payment-amounts";

const amounts = (total: number, amount: number) => ({ total, amount });

describe("resolvePaymentState", () => {
    it.each([
        [300000, 200000, false, "PARTIAL"],
        [300000, 300000, false, "FULL"],
        [300000, 0, false, "EMPTY"],
        [0, 0, false, "EMPTY"],
        [300000, 300001, false, "EXCESS"],
        [300000, 300000, true, "WHOLE"],
        [300000, 300001, true, "EXCESS"],
    ] as const)("conta %i, pago %i, no cartão %s: %s", (total, amount, onCard, state) => {
        expect(resolvePaymentState(amounts(total, amount), onCard)).toBe(state);
    });
});

describe("changeBillTotal", () => {
    it("o pago acompanha a conta enquanto é igual a ela", () => {
        expect(changeBillTotal(amounts(300000, 300000), 280000, false)).toEqual(amounts(280000, 280000));
    });

    it("depois de digitar uma parte, o pago fica como está", () => {
        expect(changeBillTotal(amounts(300000, 200000), 280000, false)).toEqual(amounts(280000, 200000));
    });

    it("no cartão, o pago é sempre a conta inteira", () => {
        expect(changeBillTotal(amounts(300000, 200000), 280000, true)).toEqual(amounts(280000, 280000));
    });
});

describe("paymentAmountsRefusal", () => {
    const wallet = { hasEntries: false, onCard: false };

    it.each([
        ["conta sem valor", 0, 0, wallet, /valor da conta/],
        ["nada pago", 300000, 0, wallet, /valor do pagamento/],
        ["pago acima da conta", 300000, 300001, wallet, /maior do que o valor da conta/],
        ["pago acima do que falta", 40000, 40001, { ...wallet, hasEntries: true }, /que falta/],
        ["parte no cartão", 300000, 200000, { ...wallet, onCard: true }, /valor inteiro/],
    ] as const)("%s", (_, total, amount, context, message) => {
        expect(paymentAmountsRefusal(amounts(total, amount), context)).toMatch(message);
    });

    it("aceita a parte na carteira e o inteiro nos dois", () => {
        expect(paymentAmountsRefusal(amounts(300000, 200000), wallet)).toBeNull();
        expect(paymentAmountsRefusal(amounts(300000, 300000), wallet)).toBeNull();
        expect(paymentAmountsRefusal(amounts(300000, 300000), { ...wallet, onCard: true })).toBeNull();
    });
});
