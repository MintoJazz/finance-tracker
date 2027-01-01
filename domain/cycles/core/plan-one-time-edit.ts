import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import { toDefinedAmount } from "@/domain/agreements/core/agreement-ledger";
import { DomainError } from "@/lib/domain-error";
import { formatMoney } from "@/lib/formatters";
import type { CycleToPay } from "./plan-cycle-payment";
import { isPayment } from "./plan-cycle-undo";

/** O que muda por estorno e novo lançamento: quanto vale e quando vence. */
export interface OneTimeTerms {
    /** Centavos, positivo; `null` sem valor definido (`DEC-043`). */
    amount: number | null;
    dueDate: string;
}

export interface OneTimeState extends OneTimeTerms {
    /** O lançamento da dívida ou do direito; `null` enquanto nada foi pago. */
    accrualId: number | null;
    /** O valor do contrato, zero sem um definido; ele pode não ser o da conta: ao pagar, dá para informar outro. */
    contractAmount: number;
    /** Já pago, recebido ou enviado para a fatura. */
    paid: number;
    /** Quitado por inteiro: o valor e a data ficam como estão até desfazer o pagamento. */
    isSettled: boolean;
}

/** A situação do pontual: sem lançamento, vale o contrato; com pagamento, a conta que nasceu com ele e o que já baixou dela. */
export function readOneTime(id: number, direction: CycleToPay["direction"], entries: LiveEntry[], contract: { amount: number; dueDate: string }): OneTimeState {
    const { amount: contractAmount, dueDate } = contract;
    if (entries.length === 0) return { accrualId: null, amount: toDefinedAmount(contractAmount), contractAmount, dueDate, paid: 0, isSettled: false };

    const own = ({ movements }: LiveEntry) => Math.abs(movements.find(({ balanceId }) => balanceId === id)?.amount ?? 0);
    const [accrual, ...others] = entries.filter(({ type }) => type === "ACCRUAL");
    if (!accrual || others.length > 0) throw new DomainError("Este lançamento não pode ser editado por aqui.");

    const amount = own(accrual);
    const paid = entries.filter((entry) => isPayment({ type: "ONE_TIME", id, from: dueDate }, direction, entry)).reduce((sum, entry) => sum + own(entry), 0);
    return { accrualId: accrual.id, amount, contractAmount, dueDate, paid, isSettled: paid >= amount };
}

/** Por que o valor não serve: não pode ficar abaixo do que já foi pago; `null` quando serve. */
export const oneTimeAmountRefusal = (amount: number, paid: number): string | null =>
    amount < paid ? `O valor não pode ser menor que o que já foi pago (${formatMoney(paid)}).` : null;

/**
 * O que a troca de valor e data pede: o ajuste do contrato e, se a conta já foi lançada, estorná-la e lançar de
 * novo (`DIR-DOM-027`), uma vez só mesmo quando os dois mudam. Os pagamentos ficam como estão. `null` quando
 * nada mudou.
 */
export function planOneTimeEdit(state: OneTimeState, next: OneTimeTerms): { reverse: number | null; amountDelta: number } | null {
    if (next.amount === state.amount && next.dueDate === state.dueDate) return null;
    if (state.isSettled) throw new DomainError("Este lançamento já está pago. Para mudar a data ou o valor, desfaça primeiro o pagamento.");

    if (next.amount === null && state.accrualId !== null) throw new DomainError("Este lançamento já foi registrado. Dá para mudar o valor, mas não tirar.");
    const refusal = oneTimeAmountRefusal(next.amount ?? 0, state.paid);
    if (refusal) throw new DomainError(refusal);
    return { reverse: state.accrualId, amountDelta: (next.amount ?? 0) - state.contractAmount };
}
