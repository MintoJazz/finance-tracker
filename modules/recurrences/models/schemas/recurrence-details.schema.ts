import { z } from "zod";
import { RecurrenceSummarySchema } from "@/domain/recurrences/models/recurrence.schema";

/** O que só a página da recorrência mostra, além do resumo (DIR-ARQ-015). */
export const RecurrenceDetailsSchema = RecurrenceSummarySchema.extend({
    description: z.string().nullable().optional(),
    createdAt: z.union([z.string(), z.date()]).optional(),
});

export type RecurrenceDetails = z.infer<typeof RecurrenceDetailsSchema>;

