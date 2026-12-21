import type { AdjustFormProps } from "@/domain/agreements/ui/blocks/adjust-form";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import type { RecurrenceDeadlinesAdjustmentValues } from "@/features/adjust-recurrence-deadlines/schemas/adjust-recurrence-deadlines.schema";

export interface AdjustRecurrenceDeadlinesModalInput {
    id: number;
    name: string;
    frequency: RecurrenceSummary["frequency"];
    dueDay: number;
    dueMonth: number | null;
    closingDay: number | null;
    closingMonth: number | null;
}

/** O que o hook entrega; o conteúdo da tela é composto em `content.ts`. */
export type AdjustRecurrenceDeadlinesModalProps = Omit<
    AdjustFormProps<RecurrenceDeadlinesAdjustmentValues>,
    "title" | "description" | "stepTitle" | "schema" | "detailsSchema" | "fields"
> & { name: string };
