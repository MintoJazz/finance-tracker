import z from "zod";
import { PaginationSearchParamsSchema } from "@/lib/schemas/route-params.schema";

export const ListWalletsSchema = z.object({
    pageRequest: PaginationSearchParamsSchema,
    search: z.string().optional(),
});

export type ListWalletsInput = z.input<typeof ListWalletsSchema>;

/** `searchParams` de `/wallets`: valor inválido cai no padrão, nunca derruba a página. */
export const WalletsSearchParamsSchema = PaginationSearchParamsSchema.extend({
    search: z.string().optional().catch(undefined),
});
