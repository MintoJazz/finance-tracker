import z from "zod";
import {
    RecurrenceDirectionSchema,
    RecurrenceFrequencySchema,
    RecurrenceItemStatusSchema,
    RecurrenceStatusSchema,
} from "@/domain/recurrences/models/recurrence.schema";
import { PaginationSearchParamsSchema } from "@/lib/schemas/route-params.schema";

export const ListRecurrencesSchema = z.object({
    pageRequest: PaginationSearchParamsSchema,
    filters: z.object({
        q: z.string().optional(),
        direction: RecurrenceDirectionSchema.optional(),
        active: RecurrenceStatusSchema.default("ALL"),
        frequency: RecurrenceFrequencySchema.optional(),
    }),
});

export type ListRecurrencesInput = z.input<typeof ListRecurrencesSchema>;

/** `searchParams` de `/recurrences`: valor inválido cai no padrão, nunca derruba a página. */
export const RecurrencesSearchParamsSchema = PaginationSearchParamsSchema.extend({
    q: z.string().optional().catch(undefined),
    direction: RecurrenceDirectionSchema.optional().catch(undefined),
    active: RecurrenceStatusSchema.catch("ALL"),
    frequency: RecurrenceFrequencySchema.optional().catch(undefined),
});

/** Os filtros da URL como as etiquetas os leem: sem status na URL, o filtro está desligado. */
export const RecurrenceUrlFiltersSchema = RecurrencesSearchParamsSchema.pick({
    q: true,
    direction: true,
    frequency: true,
}).extend({ active: RecurrenceItemStatusSchema.optional().catch(undefined) });

export type RecurrenceUrlFilters = z.infer<typeof RecurrenceUrlFiltersSchema>;
