import z from "zod";
// Aresta temporária (DIR-ARQ-023): os tipos de lançamento são de `movements`.
import { MovementEntryTypeSchema, type MovementEntryType } from "@/domain/movements/models/movement-entry.schema";
import { PaginationSearchParamsSchema } from "@/lib/schemas/route-params.schema";

const optionalCivilDate = z.iso.date().optional().catch(undefined);

/** `searchParams` de `/wallets/[id]`: cada campo inválido é ignorado. */
export const WalletProfileSearchParamsSchema = PaginationSearchParamsSchema.extend({
    q: z.string().trim().optional().catch(undefined),
    from: optionalCivilDate,
    to: optionalCivilDate,
    direction: z.enum(["CREDIT", "DEBIT"]).optional().catch(undefined),
    types: z
        .string()
        .transform((raw) =>
            raw
                .split(",")
                .map((type) => type.trim())
                .filter((type): type is MovementEntryType => MovementEntryTypeSchema.safeParse(type).success),
        )
        .optional()
        .catch(undefined),
    includeReversed: z.enum(["true", "false"]).optional().catch(undefined),
}).transform(({ page, pageSize, q, from, to, direction, types, includeReversed }) => ({
    pageRequest: { page, pageSize },
    filter: {
        q: q || undefined,
        from: from || undefined,
        to: to || undefined,
        direction,
        types: types?.length ? types : undefined,
        includeReversed: includeReversed === "true" ? true : undefined,
    },
}));
