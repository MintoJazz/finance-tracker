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

    // Quem aceita cartão é também quem não tem conta antes do pagamento.
    const ownsBill = settlesByTransfer(ref.type);
    return {
        entries: [...payments, ...(ownsBill ? entries.filter(({ type }) => type === "ACCRUAL") : [])],
        invoices: payments
            .filter(({ type }) => type === "TRANSFER")
            .flatMap(({ movements, competenceDate }) =>
                movements.filter(({ balanceId }) => balanceId !== ref.id).map(({ balanceId }) => ({ cardId: balanceId, date: competenceDate })),
            ),
    };
}

/** Só a recorrência e o avulso são pagos por transferência, no cartão. */
const settlesByTransfer = (type: CycleRef["type"]) => type === "RECURRENCE" || type === "ONE_TIME";

/** Há o que desfazer: algo pago ou, em quem aceita cartão, enviado para a fatura. */
export const hasPaymentToUndo = (type: CycleRef["type"], { paid, transferred }: { paid: number | null; transferred: number | null }) =>
    Boolean(paid) || (settlesByTransfer(type) && Boolean(transferred));

/** Baixa é a perna que reduz o ciclo. */
export function isPayment(ref: CycleRef, direction: CycleToPay["direction"], { type, movements }: LiveEntry): boolean {
    const accepted = type === "SETTLEMENT" || (type === "TRANSFER" && settlesByTransfer(ref.type));
    const own = movements.find(({ balanceId }) => balanceId === ref.id)?.amount ?? 0;
    return accepted && (direction === "DEBIT" ? own > 0 : own < 0);
}
