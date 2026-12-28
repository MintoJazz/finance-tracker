import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { resolveCycleAmountTone, resolveCycleStatusLabel } from "./cycle-status";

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
        assert.equal(resolveCycleAmountTone({ status: "PENDING", direction: "DEBIT" }), "danger");
        assert.equal(resolveCycleAmountTone({ status: "PAID", direction: "CREDIT" }), "success");
    });

    it("fica apagado enquanto é só previsão", () => {
        assert.equal(resolveCycleAmountTone({ status: "PROJECTED", direction: "DEBIT" }), "muted");
        assert.equal(resolveCycleAmountTone({ status: "UNRECORDED", direction: "CREDIT" }), "muted");
    });

    it("fica apagado quando não houve cobrança", () => {
        assert.equal(resolveCycleAmountTone({ status: "WAIVED", direction: "DEBIT" }), "muted");
    });
});
