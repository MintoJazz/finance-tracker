import type { EntryRecord } from "@/domain/movements/models/entry.schema";
import { MovementDomainError } from "./movement-errors";

export interface InvoiceAdjustment {
    cardId: number;
    /** Quanto a dívida da fatura aumenta; negativo quando diminui. */
    amount: number;
    /** Um dia da fatura, que vale para o caixa e para a competência. */
    day: string;
}

/** A parte não detalhada do valor de uma fatura: um ajuste só na conta do cartão, sem contrapartida (`DIR-DB-028`). */
export function buildInvoiceAdjustment({ cardId, amount, day }: InvoiceAdjustment): EntryRecord {
    // O ajuste de valor zero é reservado à dispensa de ciclo.
    if (!Number.isInteger(amount) || amount === 0) {
        throw new MovementDomainError("O ajuste da fatura precisa de um valor.", "INVALID_AMOUNT");
    }
    return {
        type: "ADJUSTMENT",
        description: "Valor não detalhado da fatura",
        dueDate: day,
        competenceDate: day,
        movements: [{ balanceId: cardId, amount: -amount, direction: amount > 0 ? "DEBIT" : "CREDIT" }],
    };
}
