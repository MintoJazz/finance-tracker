import type z from "zod";
import { AmountAdjustmentBaseSchema } from "@/domain/agreements/models/amount-adjustment.schema";
import { refineEffectiveFrom } from "@/domain/agreements/models/effective-from.schema";
import { idSchema } from "@/lib/schemas/id.schema";

/** Entrada da action de ajuste de valor (form + id da recorrência). */
export const AdjustRecurrenceAmountSchema = AmountAdjustmentBaseSchema.extend({
    id: idSchema("ID da recorrência inválido"),
}).superRefine(refineEffectiveFrom);

export type AdjustRecurrenceAmountInput = z.infer<typeof AdjustRecurrenceAmountSchema>;

export interface AdjustRecurrenceAmountResult {
    id: number;
    name: string;
    effectiveAt: string;
    amount: number;
    delta: number;
}
