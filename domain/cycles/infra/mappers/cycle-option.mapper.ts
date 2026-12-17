import { format } from "date-fns";
import { toCivilDate } from "@/lib/formatters";
import { CycleOption } from "@/domain/cycles/models/cycle-option.schema";
import { AggregatedCycleRow } from "@/domain/cycles/core/cycle.types";

export class CycleMapper {
    static toCycleOption(
        row: AggregatedCycleRow,
        balanceId: number
    ): CycleOption {
        const fromStr = format(toCivilDate(row.from), "yyyy-MM-dd");
        const toStr = format(toCivilDate(row.to), "yyyy-MM-dd");
        const dueStr = format(toCivilDate(row.dueDate), "yyyy-MM-dd");

        return {
            from: fromStr,
            to: toStr,
            dueDate: dueStr,
            referenceDate: fromStr,
            label: row.label,
            status: row.status,
            totalAmount: row.totalAmount,
            paidAmount: row.paidAmount,
            remainingAmount: row.remainingAmount,
            isOverdue: row.isOverdue,
            balanceId,
            agreementId: balanceId,
        };
    }
}