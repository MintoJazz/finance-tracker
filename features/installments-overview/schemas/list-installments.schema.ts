import z from "zod";
import {
    InstallmentFiltersSchema,
    InstallmentStatusSchema,
    InstallmentTypeSchema,
} from "@/domain/installments/models/installment.schema";
import { PaginationSearchParamsSchema } from "@/lib/schemas/route-params.schema";

export const ListInstallmentsSchema = z.object({
    pageRequest: PaginationSearchParamsSchema,
    filters: InstallmentFiltersSchema,
});

export type ListInstallmentsInput = z.input<typeof ListInstallmentsSchema>;

/** `searchParams` de `/installments`: valor inválido cai no padrão, nunca derruba a página. */
export const InstallmentsSearchParamsSchema = PaginationSearchParamsSchema.extend({
    q: z.string().trim().optional().catch(undefined),
    status: InstallmentStatusSchema.catch("ALL"),
    type: InstallmentTypeSchema.optional().catch(undefined),
});
