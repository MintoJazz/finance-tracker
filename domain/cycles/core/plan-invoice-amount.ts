import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import { DomainError } from "@/lib/domain-error";
import { formatMoney } from "@/lib/formatters";

/**
 * O valor definido de uma fatura (`DIR-DOM-044`): a pessoa informa o total que veio do banco, e só a diferença para os
 * lançamentos é gravada, como ajuste na conta do cartão (`DIR-DB-028`). Todo ajuste com valor num cartão é desses.
 */

/** O que a fatura tem, em centavos. A dívida é positiva. */
export interface InvoiceBreakdown {
    /** Compras, parcelas e o que mais foi lançado, sem o ajuste. */
    launched: number;
    /** O que já foi quitado. */
    settled: number;
    /** A parte do valor definido que nenhum lançamento explica; negativa quando o banco cobrou menos. */
    unitemized: number;
    /** Os ajustes que formam `unitemized`. */
    adjustmentIds: number[];
}

const SETTLEMENTS: LiveEntry["type"][] = ["SETTLEMENT", "CLAIM_PAYMENT", "CLAIM_RECEIPT", "TRANSFER", "CLAIM_OPENING"];

/** Separa os lançamentos da fatura com a mesma classificação da agregação de ciclos (`DIR-DB-045`). */
export function breakDownInvoice(cardId: number, entries: LiveEntry[]): InvoiceBreakdown {
    const breakdown: InvoiceBreakdown = { launched: 0, settled: 0, unitemized: 0, adjustmentIds: [] };
    for (const { id, type, movements } of entries) {
        // No razão, a dívida do cartão é negativa.
        const debt = movements.reduce((sum, { balanceId, amount }) => (balanceId === cardId ? sum - amount : sum), 0);
        if (type === "ADJUSTMENT") {
            breakdown.unitemized += debt;
            breakdown.adjustmentIds.push(id);
        } else if (debt < 0 && SETTLEMENTS.includes(type)) breakdown.settled -= debt;
        else breakdown.launched += debt;
    }
    return breakdown;
}

/** O que impede a fatura de ter o valor definido; `null` quando ela pode. A futura ainda não tem um total do banco. */
export function invoiceAmountBlocker({ type, from }: Pick<CycleRef, "type" | "from">, today: string): string | null {
    if (type !== "CARD_INVOICE") return "Só a fatura de um cartão pode ter o valor definido assim.";
    if (from > today) return "Esta fatura ainda não começou. Defina o valor quando ela abrir.";
    return null;
}

export interface InvoiceAmountPlan {
    /** Ajustes a estornar. */
    reversals: number[];
    /** Quanto o ajuste novo aumenta a dívida; zero quando não há o que gravar. */
    adjustment: number;
}

/** Definir de novo troca o ajuste: o antigo é estornado, e o novo leva a fatura ao total informado. */
export function planInvoiceAmount({ launched, settled, unitemized, adjustmentIds }: InvoiceBreakdown, total: number): InvoiceAmountPlan {
    if (total < settled) {
        throw new DomainError(`Já foram pagos ${formatMoney(settled)} desta fatura. O valor não pode ser menor que isso.`);
    }
    const adjustment = total - launched;
    if (adjustment === unitemized) return { reversals: [], adjustment: 0 };
    return { reversals: adjustmentIds, adjustment };
}

/** Sem o valor definido, a fatura volta a ser só a soma dos lançamentos. */
export function planInvoiceAmountRemoval({ launched, settled, adjustmentIds }: InvoiceBreakdown): InvoiceAmountPlan {
    if (adjustmentIds.length === 0) throw new DomainError("Esta fatura não tem um valor definido. Atualize a página e confira.");
    if (launched < settled) {
        throw new DomainError("O pagamento desta fatura é maior que os lançamentos dela. Desfaça primeiro o pagamento.");
    }
    return { reversals: adjustmentIds, adjustment: 0 };
}

/** O dia do ajuste: hoje ou, na fatura já fechada, o último dia dela. */
export const invoiceAdjustmentDay = (to: string, today: string): string => (today > to ? to : today);
