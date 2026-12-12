import z from "zod";
import { CardSummarySchema } from "./card.schema";

/** O que só a página do cartão mostra, além do resumo (DIR-ARQ-015). */
export const CardDetailsSchema = CardSummarySchema.extend({
    createdAt: z.date(),
});

export type CardDetails = z.infer<typeof CardDetailsSchema>;

export const GetCardProfileSchema = z.object({
    id: z.number().int().positive("ID do cartão inválido"),
});

export type GetCardProfileDTO = z.infer<typeof GetCardProfileSchema>;
