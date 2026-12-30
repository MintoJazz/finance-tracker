import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import { DomainError } from "@/lib/domain-error";
import type { CycleToPay } from "./plan-cycle-payment";

export interface CycleUndo {
    /** Lançamentos a estornar, as baixas primeiro. */
    entries: LiveEntry[];
    /** Onde a dívida caiu nas baixas por transferência: a fatura que contém a competência. */
    invoices: { cardId: number; date: string }[];
}

/**
 * O que desfazer num ciclo pago. Na parcela e na fatura saem só os pagamentos; na recorrência e no acordo
 * avulso sai também a conta que nasceu junto, e o ciclo volta a ficar sem lançamento.
 */
export function planCycleUndo({ ref, direction }: Pick<CycleToPay, "ref" | "direction">, entries: LiveEntry[]): CycleUndo {
    const payments = entries.filter((entry) => isPayment(ref, direction, entry));
    if (payments.length === 0) throw new DomainError("Não há pagamento para desfazer neste ciclo.");

    const ownsBill = ref.type === "RECURRENCE" || ref.type === "ONE_TIME";
    return {
        entries: [...payments, ...(ownsBill ? entries.filter(({ type }) => type === "ACCRUAL") : [])],
        invoices: payments
            .filter(({ type }) => type === "TRANSFER")
            .flatMap(({ movements, competenceDate }) =>
                movements.filter(({ balanceId }) => balanceId !== ref.id).map(({ balanceId }) => ({ cardId: balanceId, date: competenceDate })),
            ),
    };
}

/** Baixa é a perna que reduz o ciclo; só a recorrência e o avulso têm baixa por transferência. */
export function isPayment(ref: CycleRef, direction: CycleToPay["direction"], { type, movements }: LiveEntry): boolean {
    const accepted = type === "SETTLEMENT" || (type === "TRANSFER" && (ref.type === "RECURRENCE" || ref.type === "ONE_TIME"));
    const own = movements.find(({ balanceId }) => balanceId === ref.id)?.amount ?? 0;
    return accepted && (direction === "DEBIT" ? own > 0 : own < 0);
}
