import z from "zod";
import { MovementEntryTypeSchema, type MovementEntryType } from "@/domain/movements/models/movement-entry.schema";
import { PaginationSearchParamsSchema } from "@/lib/schemas/route-params.schema";

const optionalCivilDate = z.iso.date().optional().catch(undefined);

/** `searchParams` de `/cards/[id]`: cada campo inválido é ignorado. `from`/`to` escolhem o ciclo. */
export const CardProfileSearchParamsSchema = PaginationSearchParamsSchema.extend({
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
    range: from && to && from <= to ? { from, to } : undefined,
    filter: {
        q: q || undefined,
        direction,
        types: types?.length ? types : undefined,
        includeReversed: includeReversed === "true" ? true : undefined,
    },
}));
