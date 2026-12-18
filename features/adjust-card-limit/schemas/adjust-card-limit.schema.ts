import type z from "zod";
import {
    AmountAdjustmentBaseSchema,
    AmountAdjustmentSchema,
} from "@/modules/agreements/models/amount-adjustment.schema";
import { refineEffectiveFrom } from "@/modules/agreements/models/effective-from.schema";
import { idSchema } from "@/lib/schemas/id.schema";

/** Ajuste do limite do cartão -> novo AgreementAmountEntry. */
export const CardLimitAdjustmentSchema = AmountAdjustmentSchema;
export type CardLimitAdjustmentValues = z.infer<typeof AmountAdjustmentBaseSchema>;

/** Entrada da action (form + id do cartão). */
export const AdjustCardLimitSchema = AmountAdjustmentBaseSchema.extend({
    id: idSchema("ID do cartão inválido"),
}).superRefine(refineEffectiveFrom);
export type AdjustCardLimitInput = z.infer<typeof AdjustCardLimitSchema>;
