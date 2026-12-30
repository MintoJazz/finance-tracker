import { describe, expect, it } from "vitest";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import { DomainError } from "@/lib/domain-error";
import { planCycleUndo } from "./plan-cycle-undo";

const live = (id: number, type: LiveEntry["type"], own: number, other = 3): LiveEntry => ({
    id, type, competenceDate: "2026-12-26", movements: [{ balanceId: 40, amount: own }, { balanceId: other, amount: -own }],
});
const target = (type: "RECURRENCE" | "ONE_TIME" | "INSTALLMENT" | "CARD_INVOICE", direction: "DEBIT" | "CREDIT" = "DEBIT") => ({
    ref: { type, id: 40, from: "2026-12-01" }, direction,
});
const idsOf = (...args: Parameters<typeof planCycleUndo>) => planCycleUndo(...args).entries.map(({ id }) => id);

describe("planCycleUndo", () => {
    it.each(["RECURRENCE", "ONE_TIME"] as const)("%s: todos os pagamentos e a conta que nasceu junto", (type) => {
        expect(idsOf(target(type), [live(1, "ACCRUAL", -500, 7), live(2, "SETTLEMENT", 200), live(3, "SETTLEMENT", 300)])).toEqual([2, 3, 1]);
    });

    it("no cartão: devolve a fatura onde a dívida caiu", () => {
        const undo = planCycleUndo(target("RECURRENCE"), [live(1, "ACCRUAL", -500, 7), live(2, "TRANSFER", 500, 9)]);
        expect(undo.entries.map(({ id }) => id)).toEqual([2, 1]);
        expect(undo.invoices).toEqual([{ cardId: 9, date: "2026-12-26" }]);
    });

    it("a receber: a baixa é a que tira da conta", () => {
        expect(idsOf(target("RECURRENCE", "CREDIT"), [live(1, "ACCRUAL", 500, 7), live(2, "SETTLEMENT", -500)])).toEqual([2, 1]);
    });

    it("parcela: só os pagamentos", () => {
        expect(idsOf(target("INSTALLMENT"), [live(1, "ACCRUAL", -500, 7), live(2, "SETTLEMENT", 500)])).toEqual([2]);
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
