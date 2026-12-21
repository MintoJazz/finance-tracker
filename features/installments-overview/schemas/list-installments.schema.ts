import z from "zod";
import { InstallmentFiltersSchema } from "@/domain/installments/models/installment.schema";
import { PaginationSearchParamsSchema } from "@/lib/schemas/route-params.schema";

export const ListInstallmentsSchema = z.object({
    pageRequest: PaginationSearchParamsSchema,
    filters: InstallmentFiltersSchema,
});

export type ListInstallmentsInput = z.input<typeof ListInstallmentsSchema>;
