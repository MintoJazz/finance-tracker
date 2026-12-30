/** Os dois valores de um pagamento de ciclo, em centavos. */
export interface CyclePaymentAmounts {
    /** O valor da conta ou, no ciclo já lançado, o que falta nele. */
    total: number;
    /** O que está sendo pago agora. */
    amount: number;
}

/** `WHOLE`: no cartão, que só paga o valor inteiro (`DIR-DOM-021`). */
export type CyclePaymentState = "EMPTY" | "PARTIAL" | "FULL" | "EXCESS" | "WHOLE";

/** O que o pagamento faz com o ciclo, para a tela dizer antes de gravar. */
export function resolvePaymentState({ total, amount }: CyclePaymentAmounts, onCard: boolean): CyclePaymentState {
    if (amount > total) return "EXCESS";
    if (onCard) return "WHOLE";
    if (amount <= 0) return "EMPTY";
    return amount < total ? "PARTIAL" : "FULL";
}

/** Muda o valor da conta. O pago acompanha enquanto é a conta inteira, e sempre no cartão. */
export const changeBillTotal = ({ total, amount }: CyclePaymentAmounts, next: number, onCard: boolean): CyclePaymentAmounts => ({
    total: next,
    amount: onCard || amount === total ? next : amount,
});

/** Por que os valores não servem, ou `null`. A tela e a gravação usam a mesma regra. */
export function paymentAmountsRefusal({ total, amount }: CyclePaymentAmounts, { hasEntries, onCard }: { hasEntries: boolean; onCard: boolean }): string | null {
    if (total <= 0) return "Informe o valor da conta.";
    if (amount <= 0) return "Informe o valor do pagamento.";
    if (amount > total) return hasEntries ? "O valor é maior do que o que falta neste ciclo." : "O valor é maior do que o valor da conta.";
    if (onCard && amount !== total) return "No cartão, o pagamento precisa ser do valor inteiro.";
    return null;
}
