import { hasUndefinedAmount } from "@/domain/agreements/core/has-undefined-amount";
import type { AggregatedCycleRow } from "@/domain/cycles/models/aggregated-cycle-row.schema";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import type { RecurrenceDirection } from "@/domain/recurrences/models/recurrence.schema";
import { utcDateToCivil } from "@/lib/civil-date";
import { formatCivilPeriod } from "@/lib/formatters";

/**
 * Ciclo de conta a pagar ou a receber: o valor principal é o esperado, o pagamento é feito pela
 * carteira (há pago) e a dívida não é transferida (sem transferido). As colunas `date` chegam como
 * meia-noite UTC.
 */
export function toRecurrenceCycleItem(row: AggregatedCycleRow, direction: RecurrenceDirection): CycleListItem {
    const from = utcDateToCivil(row.from);
    const to = utcDateToCivil(row.to);
    return {
        from,
        to,
        dueDate: utcDateToCivil(row.dueDate),
        title: row.label,
        subtitle: formatCivilPeriod(from, to),
        agreement: null,
        direction,
        status: row.status,
        amount: hasUndefinedAmount(row) ? null : row.totalAmount,
        paid: row.paidAmount,
        transferred: null,
        remaining: row.remainingAmount,
        links: [],
    };
}
