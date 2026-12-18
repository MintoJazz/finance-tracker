import z from "zod";
import { PaginationSearchParamsSchema } from "@/lib/schemas/route-params.schema";

export const ListCardsSchema = z.object({
    pageRequest: PaginationSearchParamsSchema,
    search: z.string().optional(),
});

export type ListCardsInput = z.input<typeof ListCardsSchema>;

/** `searchParams` de `/cards`: valor inválido cai no padrão, nunca derruba a página. */
export const CardsSearchParamsSchema = PaginationSearchParamsSchema.extend({
    search: z.string().optional().catch(undefined),
});
