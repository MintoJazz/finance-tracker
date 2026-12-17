import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CycleTransferStatusPolicy } from "./cycle-transfer-status.policy";

const paid = { status: "PAID", remainingAmount: 0 } as const;
const partial = { status: "PARTIAL", remainingAmount: 60 } as const;
const overdue = { status: "OVERDUE", remainingAmount: 100 } as const;
const transferred = { status: "TRANSFERRED", remainingAmount: 0 } as const;

describe("CycleTransferStatusPolicy.resolve", () => {
    it("destino quitado => PAID", () => {
        assert.equal(CycleTransferStatusPolicy.resolve([paid]), "PAID");
    });

    it("destino pago só em parte => TRANSFERRED", () => {
        assert.equal(CycleTransferStatusPolicy.resolve([partial]), "TRANSFERRED");
    });

    it("destino vencido em aberto => OVERDUE, mesmo com outro destino quitado", () => {
        assert.equal(CycleTransferStatusPolicy.resolve([paid, overdue]), "OVERDUE");
    });

    it("vários destinos: só é PAID com todos quitados", () => {
        assert.equal(CycleTransferStatusPolicy.resolve([paid, paid]), "PAID");
        assert.equal(CycleTransferStatusPolicy.resolve([paid, partial]), "TRANSFERRED");
    });

    it("destino que repassou a dívida adiante não a quitou => TRANSFERRED", () => {
        assert.equal(CycleTransferStatusPolicy.resolve([transferred]), "TRANSFERRED");
    });

    it("destino não resolvido ou ausente => TRANSFERRED", () => {
        assert.equal(CycleTransferStatusPolicy.resolve([null]), "TRANSFERRED");
        assert.equal(CycleTransferStatusPolicy.resolve([paid, null]), "TRANSFERRED");
        assert.equal(CycleTransferStatusPolicy.resolve([]), "TRANSFERRED");
    });
});

describe("CycleTransferStatusPolicy.expandFilter", () => {
    it("busca também os transferidos ao filtrar por Pago ou Atrasado", () => {
        assert.deepEqual(CycleTransferStatusPolicy.expandFilter(["PAID"]), ["PAID", "TRANSFERRED"]);
        assert.deepEqual(CycleTransferStatusPolicy.expandFilter(["OVERDUE"]), ["OVERDUE", "TRANSFERRED"]);
    });

    it("não muda os demais filtros", () => {
        assert.equal(CycleTransferStatusPolicy.expandFilter(undefined), undefined);
        assert.deepEqual(CycleTransferStatusPolicy.expandFilter(["PENDING"]), ["PENDING"]);
        assert.deepEqual(CycleTransferStatusPolicy.expandFilter(["TRANSFERRED", "PAID"]), ["TRANSFERRED", "PAID"]);
    });
});
