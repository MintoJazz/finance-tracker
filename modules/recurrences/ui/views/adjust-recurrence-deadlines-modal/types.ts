import type { AdjustFormProps } from "@/domain/agreements/ui/blocks/adjust-form";
import type { RecurrenceDeadlinesAdjustmentValues } from "@/modules/recurrences/models/schemas/recurrence-adjustment.schema";
import type { RecurrenceSummary } from "@/modules/recurrences/models/schemas/recurrence-item.schema";

export interface AdjustRecurrenceDeadlinesModalInput {
    balanceId: number;
    name: string;
    frequency: RecurrenceSummary["frequency"];
    dueDay: number;
    dueMonth: number | null;
    closingDay?: number | null;
    closingMonth?: number | null;
}

export type AdjustRecurrenceDeadlinesModalProps =
    AdjustFormProps<RecurrenceDeadlinesAdjustmentValues>;
