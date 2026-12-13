import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { RECEIPT_LABELS, resolveCycleStatusLabel } from "./cycle-status";

describe("resolveCycleStatusLabel", () => {
    it('quitada é "Paga" por padrão e "Recebida" para quem passa os textos de recebimento', () => {
        assert.equal(resolveCycleStatusLabel("PAID"), "Paga");
        assert.equal(resolveCycleStatusLabel("PAID", RECEIPT_LABELS), "Recebida");
    });

    it("as demais situações não mudam com os textos de quitação", () => {
        assert.equal(resolveCycleStatusLabel("OVERDUE", RECEIPT_LABELS), "Atrasada");
        assert.equal(resolveCycleStatusLabel("TRANSFERRED", RECEIPT_LABELS), "Transferida");
    });
});
