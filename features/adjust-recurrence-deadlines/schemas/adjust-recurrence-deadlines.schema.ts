import type z from "zod";
import { EffectiveFromBaseSchema, refineEffectiveFrom } from "@/domain/agreements/models/effective-from.schema";
import { RecurrenceDeadlinesBaseSchema, RecurrenceDeadlinesSchema, refineDeadlines } from "@/domain/recurrences/models/recurrence-form.schema";
import { idSchema } from "@/lib/schemas/id.schema";

const RecurrenceDeadlinesAdjustmentBaseSchema = RecurrenceDeadlinesBaseSchema.extend(EffectiveFromBaseSchema.shape);

/** Passo 1 do mobile (sem vigência). */
export const RecurrenceDeadlinesAdjustmentDetailsSchema = RecurrenceDeadlinesSchema;

/** Ajuste de prazos -> novo CycleRule. A frequência só orienta os campos. */
export const RecurrenceDeadlinesAdjustmentSchema = RecurrenceDeadlinesAdjustmentBaseSchema.superRefine((data, ctx) => {
    refineDeadlines(data, ctx);
    refineEffectiveFrom(data, ctx);
});

export type RecurrenceDeadlinesAdjustmentValues = z.infer<typeof RecurrenceDeadlinesAdjustmentBaseSchema>;

/** Entrada da action (form + id). O use case usa a frequência do contrato. */
export const AdjustRecurrenceDeadlinesSchema = RecurrenceDeadlinesAdjustmentBaseSchema.extend({
    id: idSchema("ID da recorrência inválido"),
}).superRefine((data, ctx) => {
    refineDeadlines(data, ctx);
    refineEffectiveFrom(data, ctx);
});

export type AdjustRecurrenceDeadlinesInput = z.infer<typeof AdjustRecurrenceDeadlinesSchema>;

export interface AdjustRecurrenceDeadlinesResult {
    id: number;
    name: string;
    effectiveFrom: string;
}
