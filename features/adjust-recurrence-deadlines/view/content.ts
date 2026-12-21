import { deadlineFields } from "@/domain/recurrences/ui/components/recurrence-form/fields";
import type { FormFieldRow } from "@/types/form.types";
import {
    RecurrenceDeadlinesAdjustmentDetailsSchema,
    RecurrenceDeadlinesAdjustmentSchema,
    type RecurrenceDeadlinesAdjustmentValues,
} from "@/features/adjust-recurrence-deadlines/schemas/adjust-recurrence-deadlines.schema";

const fields = deadlineFields as unknown as FormFieldRow<RecurrenceDeadlinesAdjustmentValues>[];

export const recurrenceDeadlinesContent = (name: string) => ({
    title: "Ajustar prazos",
    description: `Ajuste o vencimento e o fechamento de ${name}. Defina quando começa a valer.`,
    stepTitle: "Prazos",
    schema: RecurrenceDeadlinesAdjustmentSchema,
    detailsSchema: RecurrenceDeadlinesAdjustmentDetailsSchema,
    fields,
});
