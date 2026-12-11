import { format } from "date-fns";
import { toCivilDate } from "@/lib/formatters";
import type { AggregatedCycleRow } from "@/modules/cycles/application/interfaces/cycle-queries.interface";
import type { CycleListItem } from "@/modules/cycles/models/cycle-list-item.schema";

// Colunas `date` do Postgres chegam como meia-noite UTC; formatar no fuso local deslocaria -1 dia.
const civil = (date: Date) => format(toCivilDate(date), "yyyy-MM-dd");

/**
 * Projeção de um ciclo de conta a pagar/receber: o valor principal é o esperado, o pagamento
 * é feito pela carteira (há pago) e a dívida não é transferida (sem transferido).
 */
export class RecurrenceCycleItemMapper {
    static toListItem(row: AggregatedCycleRow): CycleListItem {
        return {
            from: civil(row.from),
            to: civil(row.to),
            dueDate: civil(row.dueDate),
            title: row.label,
            status: row.status,
            amount: row.totalAmount,
            paid: row.paidAmount,
            transferred: null,
            remaining: row.remainingAmount,
            related: null,
        };
    }
}
