import { CircleDashed, CreditCard } from "lucide-react";
import {
    INSTALLMENT_STATUS_FILTER_THEMES,
    INSTALLMENT_TYPE_FILTER_THEMES,
} from "@/domain/installments/ui/themes/installment";
import type { InstallmentUrlFilters } from "@/features/installments-overview/schemas/list-installments.schema";
import type { Filter } from "@/types/url-filters.types";

export const INSTALLMENT_SEARCH_PLACEHOLDER = "Buscar por descrição, categoria ou cartão";

/** Etiquetas de filtro do desktop, ao lado da busca. */
export const INSTALLMENT_FILTERS: Filter<InstallmentUrlFilters>[] = [
    {
        name: "status",
        label: "Status",
        icon: CircleDashed,
        allLabel: INSTALLMENT_STATUS_FILTER_THEMES.ALL.label,
        options: [
            { value: "ACTIVE", label: INSTALLMENT_STATUS_FILTER_THEMES.ACTIVE.label },
            { value: "OVERDUE", label: INSTALLMENT_STATUS_FILTER_THEMES.OVERDUE.label },
            { value: "PAID", label: INSTALLMENT_STATUS_FILTER_THEMES.PAID.label },
        ],
    },
    {
        name: "type",
        label: "Tipo",
        icon: CreditCard,
        allLabel: INSTALLMENT_TYPE_FILTER_THEMES.ALL.label,
        options: [
            { value: "INVOICE", label: INSTALLMENT_TYPE_FILTER_THEMES.INVOICE.label },
            { value: "MONTHLY", label: INSTALLMENT_TYPE_FILTER_THEMES.MONTHLY.label },
        ],
    },
];
