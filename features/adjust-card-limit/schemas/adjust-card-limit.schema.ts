import type z from "zod";
import {
    AmountAdjustmentBaseSchema,
    AmountAdjustmentSchema,
    amountAdjustmentInputSchema,
} from "@/domain/agreements/models/amount-adjustment.schema";

/** Ajuste do limite do cartão -> novo AgreementAmountEntry. */
export const CardLimitAdjustmentSchema = AmountAdjustmentSchema;
export type CardLimitAdjustmentValues = z.infer<typeof AmountAdjustmentBaseSchema>;

/** Entrada da action (form + id do cartão). */
export const AdjustCardLimitSchema = amountAdjustmentInputSchema("ID do cartão inválido");
export type AdjustCardLimitInput = z.infer<typeof AdjustCardLimitSchema>;
