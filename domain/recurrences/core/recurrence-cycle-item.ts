import type { AggregatedCycleRow } from "@/domain/cycles/models/aggregated-cycle-row.schema";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { utcDateToCivil } from "@/lib/civil-date";

/**
 * Ciclo de conta a pagar ou a receber: o valor principal é o esperado, o pagamento é feito pela
 * carteira (há pago) e a dívida não é transferida (sem transferido). As colunas `date` chegam como
 * meia-noite UTC.
 */
export function toRecurrenceCycleItem(row: AggregatedCycleRow): CycleListItem {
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
