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
 * O que desfazer num ciclo pago: só os pagamentos. Na recorrência, no pontual e na parcela sai também a conta que
 * nasceu com o pagamento, e o ciclo volta a ficar sem lançamento. O pontual e a parcela antigos, que nasciam lançados,
 * ficam iguais aos novos: a dívida deles passa a ser a do contrato (`DEC-039`, `DEC-045`). A parcela lançada com um
 * valor diferente do contrato fica, porque sem ela a dívida mudaria.
 */
export function planCycleUndo({ ref, direction, expected }: Pick<CycleToPay, "ref" | "direction" | "expected">, entries: LiveEntry[]): CycleUndo {
    const payments = entries.filter((entry) => isPayment(ref, direction, entry));
    if (payments.length === 0) throw new DomainError("Não há pagamento para desfazer neste ciclo.");

    const bills = entries.filter(({ type }) => type === "ACCRUAL");
    const billed = bills.reduce((sum, { movements }) => sum + Math.abs(movements.find(({ balanceId }) => balanceId === ref.id)?.amount ?? 0), 0);
    // A fatura tem lançamento antes de ser paga.
    const ownsBill = ref.type === "RECURRENCE" || ref.type === "ONE_TIME" || (ref.type === "INSTALLMENT" && billed === expected);
    return {
        entries: [...payments, ...(ownsBill ? bills : [])],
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
