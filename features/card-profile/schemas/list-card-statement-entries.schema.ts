import { z } from "zod";
import { MovementEntryFiltersSchema } from "@/domain/movements/models/movement-entry.schema";
import { idSchema } from "@/lib/schemas/id.schema";
import { PaginationSearchParamsSchema } from "@/lib/schemas/route-params.schema";

export const ListCardStatementEntriesSchema = z.object({
    cardId: idSchema("ID do cartão inválido"),
    pageRequest: PaginationSearchParamsSchema,
    filter: MovementEntryFiltersSchema.partial().optional(),
});

export type ListCardStatementEntriesInput = z.input<typeof ListCardStatementEntriesSchema>;
