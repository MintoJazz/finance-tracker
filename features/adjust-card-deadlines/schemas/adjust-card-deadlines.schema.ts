import type z from "zod";
import { CardFormSchema } from "@/domain/cards/models/card.schema";
import { idSchema } from "@/lib/schemas/id.schema";
import { EffectiveFromBaseSchema, refineEffectiveFrom } from "@/modules/agreements/models/effective-from.schema";

/** Cartão é sempre mensal: fechamento e vencimento são obrigatórios (1–31). */
export const CardDeadlinesDetailsSchema = CardFormSchema.pick({ closingDay: true, dueDay: true });
const CardDeadlinesBaseSchema = CardDeadlinesDetailsSchema.extend(EffectiveFromBaseSchema.shape);

/** Ajuste do ciclo da fatura -> novo CycleRule. */
export const CardDeadlinesAdjustmentSchema = CardDeadlinesBaseSchema.superRefine(refineEffectiveFrom);
export type CardDeadlinesAdjustmentValues = z.infer<typeof CardDeadlinesBaseSchema>;

/** Entrada da action (form + id do cartão). */
export const AdjustCardDeadlinesSchema = CardDeadlinesBaseSchema.extend({
    id: idSchema("ID do cartão inválido"),
}).superRefine(refineEffectiveFrom);
export type AdjustCardDeadlinesInput = z.infer<typeof AdjustCardDeadlinesSchema>;
