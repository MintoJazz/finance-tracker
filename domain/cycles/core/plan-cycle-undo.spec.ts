import { describe, expect, it } from "vitest";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import { DomainError } from "@/lib/domain-error";
import { hasPaymentToUndo, planCycleUndo } from "./plan-cycle-undo";

const live = (id: number, type: LiveEntry["type"], own: number, other = 3): LiveEntry => ({
    id, type, competenceDate: "2026-12-26", movements: [{ balanceId: 40, amount: own }, { balanceId: other, amount: -own }],
});
const target = (type: "RECURRENCE" | "ONE_TIME" | "INSTALLMENT" | "CARD_INVOICE", direction: "DEBIT" | "CREDIT" = "DEBIT", expected = 500) => ({
    ref: { type, id: 40, from: "2026-12-01" }, direction, expected,
});
const idsOf = (...args: Parameters<typeof planCycleUndo>) => planCycleUndo(...args).entries.map(({ id }) => id);

describe("hasPaymentToUndo", () => {
    it.each([
        ["RECURRENCE", 500, null, true],
        ["RECURRENCE", 0, 500, true],
        ["ONE_TIME", 0, 500, true],
        ["INSTALLMENT", 200, null, true],
        ["INSTALLMENT", null, null, false],
        ["CARD_INVOICE", 0, 500, false],
        ["RECURRENCE", 0, null, false],
    ] as const)("%s, pago %s e na fatura %s: %s", (type, paid, transferred, expected) => {
        expect(hasPaymentToUndo(type, { paid, transferred })).toBe(expected);
    });
});

describe("planCycleUndo", () => {
    it("recorrência: todos os pagamentos e a conta que nasceu junto", () => {
        expect(idsOf(target("RECURRENCE"), [live(1, "ACCRUAL", -500, 7), live(2, "SETTLEMENT", 200), live(3, "SETTLEMENT", 300)])).toEqual([2, 3, 1]);
    });

    it("pontual: os pagamentos, da carteira ou do cartão, e a conta que nasceu junto", () => {
        expect(idsOf(target("ONE_TIME"), [live(1, "ACCRUAL", -500, 7), live(2, "SETTLEMENT", 200), live(3, "SETTLEMENT", 300)])).toEqual([2, 3, 1]);
        expect(idsOf(target("ONE_TIME"), [live(1, "ACCRUAL", -500, 7), live(2, "TRANSFER", 500, 9)])).toEqual([2, 1]);
    });

    it("no cartão: devolve a fatura onde a dívida caiu", () => {
        const undo = planCycleUndo(target("RECURRENCE"), [live(1, "ACCRUAL", -500, 7), live(2, "TRANSFER", 500, 9)]);
        expect(undo.entries.map(({ id }) => id)).toEqual([2, 1]);
        expect(undo.invoices).toEqual([{ cardId: 9, date: "2026-12-26" }]);
    });

    it("a receber: a baixa é a que tira da conta", () => {
        expect(idsOf(target("RECURRENCE", "CREDIT"), [live(1, "ACCRUAL", 500, 7), live(2, "SETTLEMENT", -500)])).toEqual([2, 1]);
    });

    it("parcela: os pagamentos e o lançamento, que volta a sair do contrato", () => {
        expect(idsOf(target("INSTALLMENT"), [live(1, "ACCRUAL", -500, 7), live(2, "SETTLEMENT", 500)])).toEqual([2, 1]);
    });

    it("parcela lançada com valor diferente do contrato: só os pagamentos, para a dívida não mudar", () => {
        expect(idsOf(target("INSTALLMENT", "DEBIT", 400), [live(1, "ACCRUAL", -500, 7), live(2, "SETTLEMENT", 500)])).toEqual([2]);
    });

    it("fatura: só os pagamentos dela, nunca as compras nem o que foi transferido para ela", () => {
        expect(idsOf(target("CARD_INVOICE"), [live(1, "DIRECT", -500, 7), live(2, "TRANSFER", -300, 41), live(3, "SETTLEMENT", 800)])).toEqual([3]);
    });

    it("ajuste fica como está", () => {
        expect(idsOf(target("RECURRENCE"), [live(1, "ACCRUAL", -500, 7), live(2, "ADJUSTMENT", 100), live(3, "SETTLEMENT", 400)])).toEqual([3, 1]);
    });

    it("sem pagamento, recusa", () => {
        expect(() => planCycleUndo(target("RECURRENCE"), [live(1, "ACCRUAL", -500, 7)])).toThrow(DomainError);
        expect(() => planCycleUndo(target("INSTALLMENT"), [live(1, "ACCRUAL", -500, 7), live(2, "TRANSFER", 500, 9)])).toThrow(DomainError);
    });
});
