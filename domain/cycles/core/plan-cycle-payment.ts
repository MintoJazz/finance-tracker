import type { CycleDirection } from "@/domain/cycles/models/cycle-list-item.schema";
import type { CycleRange } from "@/domain/cycles/models/cycle-primitives.schema";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import type { NewEntry } from "@/domain/movements/models/entry.schema";
import { DomainError } from "@/lib/domain-error";
import { paymentAmountsRefusal } from "./cycle-payment-amounts";

/** O pagamento guarda o dia em que o dinheiro saiu ou entrou, então a tela e a gravação recusam o futuro. */
export const FUTURE_PAYMENT_DATE_MESSAGE = "A data do pagamento não pode ser futura.";

/** O ciclo como está no razão, no que o pagamento precisa. Valores em centavos, datas civis. */
export interface CycleToPay {
    ref: CycleRef;
    /** Último dia do ciclo; o primeiro é `ref.from`. */
    to: string;
    dueDate: string;
    /** Nome do acordo, que vira a descrição dos lançamentos. */
    description: string;
    /** Descrição da conta que nasce com o pagamento, quando não é o nome do acordo: a parcela leva o número dela. */
    billDescription?: string;
    /** A pagar (`DEBIT`) ou a receber (`CREDIT`). */
    direction: CycleDirection;
    hasEntries: boolean;
    /** O que falta quitar: do que já foi lançado ou da parcela, que é dívida certa. Zero no resto sem lançamento. */
    remaining: number;
    /** Valor previsto pelo contrato. */
    expected: number;
    categoryId: number | null;
    /** Só na parcela: a data dela no parcelamento. */
    competence: string | null;
}

export interface CyclePayment {
    /** Valor da conta que nasce com o pagamento. O ciclo já lançado e a parcela o ignoram: neles vale o que falta. */
    total: number;
    /** O que foi pago agora: a conta inteira ou uma parte dela. */
    amount: number;
    /** Dia em que o dinheiro saiu ou entrou, ou o da compra no cartão. */
    paidOn: string;
    payer:
        | { kind: "WALLET"; id: number }
        /** `invoice`: a fatura escolhida ou, sem escolha, a que contém `paidOn`. */
        | { kind: "CREDIT"; id: number; invoice: CycleRange | null };
}

/** Só a recorrência e o acordo avulso a pagar podem ir para a fatura de um cartão (`DIR-DOM-021`). */
export const cycleAcceptsCard = ({ ref, direction }: Pick<CycleToPay, "ref" | "direction">): boolean =>
    direction === "DEBIT" && (ref.type === "RECURRENCE" || ref.type === "ONE_TIME");

/** Os dias comuns a dois períodos; `null` quando não há nenhum. */
function commonDays(a: CycleRange, b: CycleRange): CycleRange | null {
    const common = { from: a.from > b.from ? a.from : b.from, to: a.to < b.to ? a.to : b.to };
    return common.from > common.to ? null : common;
}

/** Se a fatura serve para pagar o ciclo no cartão. O acordo avulso (`period` nulo) tem um ciclo só, e cabe em qualquer uma. */
export const invoiceFitsCycle = (period: CycleRange | null, invoice: CycleRange): boolean => period === null || commonDays(period, invoice) !== null;

const clamp = (day: string, { from, to }: CycleRange) => (day < from ? from : day > to ? to : day);

/** A conta tem valor certo: já foi lançada ou é uma parcela, que só muda em "Ajustar valores". Nas outras, ele é informado ao pagar. */
const hasFixedBill = ({ ref, hasEntries }: Pick<CycleToPay, "ref" | "hasEntries">): boolean => hasEntries || ref.type === "INSTALLMENT";

/** O que impede o ciclo de ser pago, qualquer que seja o pagamento; `null` quando ele pode. */
export function cyclePaymentBlocker(cycle: CycleToPay): string | null {
    const { ref, remaining, direction } = cycle;
    if (hasFixedBill(cycle)) {
        if (remaining > 0) return null;
        return direction === "CREDIT"
            ? "Não há nada a receber neste ciclo: ele já foi recebido ou dispensado."
            : "Não há nada a pagar neste ciclo: ele já foi pago, transferido ou dispensado.";
    }
    if (ref.type === "CARD_INVOICE") return "Não há nada lançado neste ciclo para pagar.";
    return null;
}

/** A conta nasce com o pagamento e toda conta tem categoria: a do acordo sem uma é escolhida ao pagar (`DEC-039`). */
export const needsCategoryToPay = ({ hasEntries, categoryId }: Pick<CycleToPay, "hasEntries" | "categoryId">): boolean => !hasEntries && categoryId === null;

/**
 * Decide se o ciclo pode ser pago assim e quais lançamentos nascem. O ciclo sem lançamento ganha dois:
 * a conta inteira (`ACCRUAL`) e a baixa do que foi pago; só a baixa faria um valor parcial aparecer
 * como pago (`DIR-DOM-042`). A baixa é `SETTLEMENT` na carteira e `TRANSFER` no cartão, com a data real no caixa e
 * a competência dentro do ciclo (`DIR-DB-041`).
 */
export function planCyclePayment(cycle: CycleToPay, payment: CyclePayment, today: string): NewEntry[] {
    const { ref, direction, hasEntries, remaining, categoryId, description, dueDate } = cycle;
    const { amount, paidOn, payer } = payment;

    if (paidOn > today) throw new DomainError(FUTURE_PAYMENT_DATE_MESSAGE);
    const blocker = cyclePaymentBlocker(cycle);
    if (blocker) throw new DomainError(blocker);
    if (needsCategoryToPay(cycle)) throw new DomainError("Escolha a categoria deste acordo para registrar o pagamento.");
    if (payer.kind === "CREDIT" && !cycleAcceptsCard(cycle)) {
        throw new DomainError("O cartão só pode pagar recorrências e acordos avulsos a pagar. Escolha uma carteira.");
    }
    const isFixed = hasFixedBill(cycle);
    const total = isFixed ? remaining : payment.total;
    const refusal = paymentAmountsRefusal({ total, amount }, { hasEntries: isFixed, onCard: payer.kind === "CREDIT" });
    if (refusal) throw new DomainError(refusal);

    const range = { from: ref.from, to: cycle.to };
    const billDay = cycle.competence ?? clamp(dueDate, range);
    const competenceDate = payer.kind === "CREDIT" ? cardCompetence(ref, range, billDay, payer.invoice) : billDay;
    const isToPay = direction === "DEBIT";
    const entries: NewEntry[] = [];

    if (!hasEntries && categoryId !== null) {
        const [outOf, into] = isToPay ? [ref.id, categoryId] : [categoryId, ref.id];
        // A conta nunca fica depois da baixa: quem apura o atraso liga a baixa à conta anterior a ela.
        const accrualDay = competenceDate < billDay ? competenceDate : billDay;
        entries.push({ amount: total, description: cycle.billDescription ?? description, type: "ACCRUAL", outOf, into, dueDate: billDay, competenceDate: accrualDay });
    }

    const [outOf, into] = isToPay ? [payer.id, ref.id] : [ref.id, payer.id];
    entries.push({ amount, description, type: payer.kind === "CREDIT" ? "TRANSFER" : "SETTLEMENT", outOf, into, dueDate: paidOn, competenceDate });
    return entries;
}

/**
 * A transferência tem uma competência só, que vale para o ciclo e para a fatura: o dia comum aos dois
 * mais próximo do dia da conta. O acordo avulso tem um ciclo só, então basta estar na fatura.
 */
function cardCompetence(ref: CycleRef, range: CycleRange, billDay: string, invoice: CycleRange | null): string {
    if (!invoice) throw new DomainError("O cartão não tem fatura na data do pagamento.");
    if (ref.type === "ONE_TIME") return clamp(billDay, invoice);

    const common = commonDays(invoice, range);
    if (!common) throw new DomainError("A fatura do cartão não tem nenhum dia em comum com o ciclo. Escolha outra fatura ou pague pela carteira.");
    return clamp(billDay, common);
}
