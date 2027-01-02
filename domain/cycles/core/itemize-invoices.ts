import type { CycleRange } from "@/domain/cycles/models/cycle-primitives.schema";
import type { UnitemizedInvoice } from "@/domain/cycles/models/unitemized-invoice.schema";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import { DomainError } from "@/lib/domain-error";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { breakDownInvoice } from "./plan-invoice-amount";

/**
 * Detalhar uma fatura (`DIR-DOM-044`): a compra que já estava no total do banco sai do valor não detalhado, e o total
 * não muda.
 */

/** A fatura com o valor não detalhado e os ajustes que o formam. */
export type AdjustedInvoice = UnitemizedInvoice & { adjustmentIds: number[] };

/** As faturas de um cartão com valor a detalhar. O ajuste que diminui o total não tem o que detalhar. */
export function toAdjustedInvoices(cardId: number, adjustments: readonly LiveEntry[], periodOf: (date: string) => CycleRange | null): AdjustedInvoice[] {
    const byInvoice = new Map<string, { period: CycleRange; entries: LiveEntry[] }>();
    for (const entry of adjustments) {
        const period = periodOf(entry.competenceDate);
        if (!period) continue;
        const group = byInvoice.get(period.from) ?? { period, entries: [] };
        group.entries.push(entry);
        byInvoice.set(period.from, group);
    }
    return [...byInvoice.values()].flatMap(({ period, entries }) => {
        const { unitemized, adjustmentIds } = breakDownInvoice(cardId, entries);
        return unitemized > 0 ? [{ from: period.from, to: period.to, amount: unitemized, adjustmentIds }] : [];
    });
}

/** A fatura que contém o dia. */
export const invoiceAt = <T extends CycleRange>(invoices: readonly T[], day: string): T | undefined => invoices.find(({ from, to }) => from <= day && day <= to);

/** Uma compra ou parcela que já estava no total: um dia da fatura dela e o valor, em centavos. */
export interface InvoicePart {
    day: string;
    amount: number;
}

export interface Itemization {
    invoice: AdjustedInvoice;
    /** O que continua sem detalhe; zero quando tudo foi detalhado. */
    left: number;
}

/** Quanto sobra em cada fatura. A parcela de uma fatura sem valor definido não tira nada: ela só soma. */
export function planItemization(invoices: readonly AdjustedInvoice[], parts: readonly InvoicePart[]): Itemization[] {
    const plan = new Map<AdjustedInvoice, number>();
    for (const { day, amount } of parts) {
        const invoice = invoiceAt(invoices, day);
        if (invoice) plan.set(invoice, (plan.get(invoice) ?? 0) + amount);
    }
    if (plan.size === 0) throw new DomainError('Esta fatura não tem valor não detalhado. Desligue "Já está no total da fatura".');

    return [...plan].map(([invoice, taken]) => {
        if (taken > invoice.amount) {
            throw new DomainError(
                `A fatura de ${formatCivilDate(invoice.from)} a ${formatCivilDate(invoice.to)} só tem ${formatMoney(invoice.amount)} não detalhados, menos que os ${formatMoney(taken)} que entrariam nela. Corrija o valor da fatura ou desligue "Já está no total da fatura".`,
            );
        }
        return { invoice, left: invoice.amount - taken };
    });
}
