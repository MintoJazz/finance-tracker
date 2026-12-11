import z from "zod";
import { MovementDirectionEnumSchema } from "./movement.schema";
import {
    MovementEntryType,
    MovementEntryTypeSchema,
} from "./movement-entry.schema";

export const WalletMovementTypeSchema = MovementEntryTypeSchema;

export type WalletMovementType = MovementEntryType;

export const WalletMovementFiltersSchema = z.object({
    q: z.string().optional(),
    from: z.string().optional(),
    to: z.string().optional(),
    direction: MovementDirectionEnumSchema.optional(),
    types: z.array(WalletMovementTypeSchema).optional(),
    includeReversed: z.boolean().optional(),
});

export type WalletMovementFilters = z.infer<typeof WalletMovementFiltersSchema>;

export const GetWalletMovementsDTOSchema = z.object({
    walletId: z.number().int().positive("ID da carteira inválido"),
    pageRequest: z.object({
        page: z.coerce.number().int().positive().optional(),
        pageSize: z.coerce.number().int().positive().optional(),
    }),
    filter: WalletMovementFiltersSchema.optional(),
});

export type GetWalletMovementsDTO = z.infer<typeof GetWalletMovementsDTOSchema>;
