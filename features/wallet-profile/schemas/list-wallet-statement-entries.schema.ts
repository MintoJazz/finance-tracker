import { z } from "zod";
import { MovementEntryFiltersSchema } from "@/domain/movements/models/movement-entry.schema";

export const ListWalletStatementEntriesSchema = z.object({
    walletId: z.number().int().positive("ID da carteira inválido"),
    pageRequest: z.object({
        page: z.coerce.number().int().positive().optional(),
        pageSize: z.coerce.number().int().positive().optional(),
    }),
    filter: MovementEntryFiltersSchema.optional(),
});

export type ListWalletStatementEntriesInput = z.input<typeof ListWalletStatementEntriesSchema>;
