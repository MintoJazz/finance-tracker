import { describe, expect, it } from "vitest";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import { oneTimeAmountRefusal, planOneTimeEdit, readOneTime } from "./plan-one-time-edit";

const DUE = "2027-01-15";
const live = (id: number, type: LiveEntry["type"], own: number): LiveEntry => ({
    id, type, competenceDate: DUE, movements: [{ balanceId: 60, amount: own }, { balanceId: 9, amount: -own }],
});

const CONTRACT = { amount: 85000, dueDate: DUE };

describe("readOneTime", () => {
    it("a pagar: soma o que saiu pela carteira e pelo cartão", () => {
        const entries = [live(1, "ACCRUAL", -85000), live(2, "SETTLEMENT", 5000), live(3, "TRANSFER", 10000)];
        expect(readOneTime(60, "DEBIT", entries, CONTRACT)).toEqual({ accrualId: 1, amount: 85000, contractAmount: 85000, dueDate: DUE, paid: 15000, isSettled: false });
    });

    it("a receber: os sinais se invertem; pago inteiro, está quitado", () => {
        expect(readOneTime(60, "CREDIT", [live(1, "ACCRUAL", 85000), live(2, "SETTLEMENT", -85000)], CONTRACT)).toMatchObject({ paid: 85000, isSettled: true });
    });

    it("sem lançamento, vale o contrato", () => {
        expect(readOneTime(60, "DEBIT", [], CONTRACT)).toEqual({ accrualId: null, amount: 85000, contractAmount: 85000, dueDate: DUE, paid: 0, isSettled: false });
    });

    it("sem valor definido nem lançamento, não há número; pago, vale o que foi informado", () => {
        expect(readOneTime(60, "DEBIT", [], { ...CONTRACT, amount: 0 })).toMatchObject({ amount: null, contractAmount: 0 });
        expect(readOneTime(60, "DEBIT", [live(1, "ACCRUAL", -7000)], { ...CONTRACT, amount: 0 })).toMatchObject({ amount: 7000, contractAmount: 0 });
    });

    it.each([["com pagamento e sem", [live(2, "SETTLEMENT", 1)]], ["com mais de um", [live(1, "ACCRUAL", -1), live(2, "ACCRUAL", -1)]]])("recusa %s lançamento da dívida", (_, entries) => {
        expect(() => readOneTime(60, "DEBIT", entries, CONTRACT)).toThrow(/não pode ser editado/);
    });
});

describe("planOneTimeEdit", () => {
    const state = { accrualId: 1, amount: 85000, contractAmount: 85000, dueDate: DUE, paid: 5000, isSettled: false };

    it("nada mudou: nada a gravar, mesmo quitado", () => {
        expect(planOneTimeEdit(state, { amount: 85000, dueDate: DUE })).toBeNull();
        expect(planOneTimeEdit({ ...state, isSettled: true }, { amount: 85000, dueDate: DUE })).toBeNull();
    });

    it("valor, data ou os dois: um estorno só, com a diferença do valor", () => {
        expect(planOneTimeEdit(state, { amount: 90000, dueDate: DUE })).toEqual({ reverse: 1, amountDelta: 5000 });
        expect(planOneTimeEdit(state, { amount: 85000, dueDate: "2027-02-01" })).toEqual({ reverse: 1, amountDelta: 0 });
        expect(planOneTimeEdit(state, { amount: 5000, dueDate: "2026-01-01" })).toEqual({ reverse: 1, amountDelta: -80000 });
    });

    it("sem lançamento, só ajusta o contrato", () => {
        expect(planOneTimeEdit({ ...state, accrualId: null, paid: 0 }, { amount: 90000, dueDate: DUE })).toEqual({ reverse: null, amountDelta: 5000 });
    });

    it("o valor entra e sai enquanto nada foi lançado; depois, não sai", () => {
        const open = { ...state, accrualId: null, paid: 0 };
        expect(planOneTimeEdit({ ...open, amount: null, contractAmount: 0 }, { amount: 9000, dueDate: DUE })).toEqual({ reverse: null, amountDelta: 9000 });
        expect(planOneTimeEdit(open, { amount: null, dueDate: DUE })).toEqual({ reverse: null, amountDelta: -85000 });
        expect(planOneTimeEdit({ ...open, amount: null, contractAmount: 0 }, { amount: null, dueDate: DUE })).toBeNull();
        expect(() => planOneTimeEdit({ ...state, paid: 0 }, { amount: null, dueDate: DUE })).toThrow(/mas não tirar/);
    });

    it("a conta paga com outro valor: o contrato vai para o valor novo", () => {
        expect(planOneTimeEdit({ ...state, amount: 90000 }, { amount: 95000, dueDate: DUE })).toEqual({ reverse: 1, amountDelta: 10000 });
    });

    it("recusa valor abaixo do pago e qualquer mudança depois de quitado", () => {
        expect(() => planOneTimeEdit(state, { amount: 4999, dueDate: DUE })).toThrow(/menor que o que já foi pago/);
        expect(() => planOneTimeEdit({ ...state, isSettled: true }, { amount: 85000, dueDate: "2027-02-01" })).toThrow(/desfaça primeiro/);
        expect(oneTimeAmountRefusal(5000, 5000)).toBeNull();
    });
});
