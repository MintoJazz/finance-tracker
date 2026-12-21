import z from "zod";
import { CivilDateSchema } from "@/lib/schemas/civil-date.schema";

export const RecurrenceCycleStatusFilterSchema = z.enum(["ALL", "OVERDUE", "PENDING", "PAID"]);
export type RecurrenceCycleStatusFilter = z.infer<typeof RecurrenceCycleStatusFilterSchema>;

/** `searchParams` do perfil: valor inválido cai no padrão. */
export const RecurrenceCycleFiltersSchema = z.object({
    offset: z.coerce.number().int().catch(0),
    status: RecurrenceCycleStatusFilterSchema.catch("ALL"),
    includeProjected: z
        .string()
        .optional()
        .transform((value) => value !== "false")
        .catch(true),
    from: CivilDateSchema.optional().catch(undefined),
    to: CivilDateSchema.optional().catch(undefined),
});

export type RecurrenceCycleFilters = z.infer<typeof RecurrenceCycleFiltersSchema>;
