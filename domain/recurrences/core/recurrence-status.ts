import type { RecurrenceItemStatus, RecurrenceSummary } from "../models/recurrence.schema";

/** Situação pela ativação e pelo vencimento: desativada vence atraso. */
export function getRecurrenceStatus(
    item: Pick<RecurrenceSummary, "isActive" | "isOverdue"> & { status?: RecurrenceItemStatus },
): RecurrenceItemStatus {
    if (item.status) return item.status;
    if (!item.isActive) return "INACTIVE";
    return item.isOverdue ? "OVERDUE" : "ACTIVE";
}
