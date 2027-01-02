import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { pickDefaultInvoice } from "./pick-default-invoice";

type Input = {
    /** As faturas do ano aberto; o ano de uma fatura é o do vencimento. */
    items: readonly CycleListItem[];
    date: string | null | undefined;
    year: number;
    /** O ano da data. */
    dateYear: number;
    /** O ano seguinte já foi lido e não tem a fatura da data. */
    nextYearChecked: boolean;
};

export type InvoiceLocation = { kind: "open-year"; year: number; nextYearChecked: boolean } | { kind: "choose"; invoice: CycleListItem | null };

/** Quantos anos separam o ano da referência do ano de hoje: a fatura da compra de outro ano abre nele. */
export function invoiceYearOffset(reference: string | undefined, currentYear: number): number {
    const year = Number(reference?.slice(0, 4));
    return Number.isInteger(year) && year >= 2000 && year <= 2100 ? year - currentYear : 0;
}

/**
 * Procura a fatura de uma data quando só se lê um ano por vez. Uma compra do fim do ano pode
 * vencer no ano seguinte: se todas as faturas do ano da data terminam antes dela, o próximo
 * passo é abrir o ano seguinte. Se lá também não houver, volta e usa a escolha padrão.
 */
export function locateDefaultInvoice({ items, date, year, dateYear, nextYearChecked }: Input): InvoiceLocation {
    if (year === dateYear + 1) {
        const containing = date ? items.find((item) => item.from <= date && date <= item.to) : undefined;
        return containing ? { kind: "choose", invoice: containing } : { kind: "open-year", year: dateYear, nextYearChecked: true };
    }
    if (year !== dateYear) return { kind: "open-year", year: dateYear, nextYearChecked };
    if (date && !nextYearChecked && items.every((item) => item.to < date)) return { kind: "open-year", year: dateYear + 1, nextYearChecked };
    return { kind: "choose", invoice: pickDefaultInvoice(items, date) };
}
