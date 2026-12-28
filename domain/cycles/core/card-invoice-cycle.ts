import type { AggregatedCycleRow } from "@/domain/cycles/models/aggregated-cycle-row.schema";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { utcDateToCivil } from "@/lib/civil-date";
import { formatCivilPeriod } from "@/lib/formatters";

/**
 * A fatura do cartão na lista de ciclos (`CycleListItem`, `DIR-FE-022`): o ciclo inteiro do cartão,
 * com o que já foi pago e o que resta. Fatura é sempre a pagar.
 */
export function toCardInvoiceCycle(row: AggregatedCycleRow): CycleListItem {
    const from = utcDateToCivil(row.from);
    const to = utcDateToCivil(row.to);
    return {
        from,
        to,
        dueDate: utcDateToCivil(row.dueDate),
        title: row.label,
        subtitle: formatCivilPeriod(from, to),
        agreement: null,
        direction: "DEBIT",
        status: row.status,
        amount: row.totalAmount,
        paid: row.paidAmount,
        transferred: null,
        remaining: row.remainingAmount,
        links: [],
    };
}
