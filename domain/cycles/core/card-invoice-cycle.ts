import type { AggregatedCycleRow } from "@/domain/cycles/models/aggregated-cycle-row.schema";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { utcDateToCivil } from "@/lib/civil-date";

/**
 * A fatura do cartão na lista de ciclos (`CycleListItem`, `DIR-FE-022`): o ciclo inteiro do cartão,
 * com o que já foi pago e o que resta.
 */
export function toCardInvoiceCycle(row: AggregatedCycleRow): CycleListItem {
    return {
        from: utcDateToCivil(row.from),
        to: utcDateToCivil(row.to),
        dueDate: utcDateToCivil(row.dueDate),
        title: row.label,
        status: row.status,
        amount: row.totalAmount,
        paid: row.paidAmount,
        transferred: null,
        remaining: row.remainingAmount,
        links: [],
    };
}
