import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { resolveCycleAmountTone, resolveCycleMainAmount, resolveCycleStatusLabel } from "./cycle-status";

describe("resolveCycleStatusLabel", () => {
    it('quitada é "Paga" quando a pagar e "Recebida" quando a receber', () => {
        assert.equal(resolveCycleStatusLabel("PAID", "DEBIT"), "Paga");
        assert.equal(resolveCycleStatusLabel("PAID", "CREDIT"), "Recebida");
    });

    it("as demais situações não mudam com a direção", () => {
        assert.equal(resolveCycleStatusLabel("OVERDUE", "CREDIT"), "Atrasada");
        assert.equal(resolveCycleStatusLabel("TRANSFERRED", "CREDIT"), "Transferida");
        assert.equal(resolveCycleStatusLabel("WAIVED", "DEBIT"), "Dispensada");
    });
});

describe("resolveCycleAmountTone", () => {
    it("segue a direção, também depois de quitada", () => {
        assert.equal(resolveCycleAmountTone({ status: "PENDING", direction: "DEBIT", amount: 100 }), "danger");
        assert.equal(resolveCycleAmountTone({ status: "PAID", direction: "CREDIT", amount: 100 }), "success");
    });

    it("fica apagado enquanto é só previsão", () => {
        assert.equal(resolveCycleAmountTone({ status: "PROJECTED", direction: "DEBIT", amount: 100 }), "muted");
        assert.equal(resolveCycleAmountTone({ status: "UNRECORDED", direction: "CREDIT", amount: 100 }), "muted");
    });

    it("fica apagado sem valor definido", () => {
        assert.equal(resolveCycleAmountTone({ status: "PENDING", direction: "DEBIT", amount: null }), "muted");
    });

    it("fica apagado quando não houve cobrança", () => {
        assert.equal(resolveCycleAmountTone({ status: "WAIVED", direction: "DEBIT", amount: 100 }), "muted");
    });
});

describe("resolveCycleMainAmount", () => {
    it.each([
        ["pago em parte: o que falta, e o total como apoio", 200, 200, { amount: 200, total: 400 }],
        ["sem pagamento: o valor do ciclo", 0, 400, { amount: 400, total: null }],
        ["pago por inteiro: o valor do ciclo", 400, 0, { amount: 400, total: null }],
        ["na fatura, sem pagamento próprio: o valor do ciclo", null, 0, { amount: 400, total: null }],
    ] as const)("%s", (_, paid, remaining, expected) => {
        assert.deepEqual(resolveCycleMainAmount({ amount: 400, paid, remaining }), expected);
    });
});
