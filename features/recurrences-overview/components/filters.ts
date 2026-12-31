import { ArrowUpDown, CircleDashed, Repeat } from "lucide-react";
import {
    RECURRENCE_DIRECTION_FILTER_THEMES,
    RECURRENCE_FREQUENCY_LABELS,
    RECURRENCE_STATUS_FILTER_THEMES,
} from "@/domain/recurrences/ui/themes/recurrence";
import type { RecurrenceUrlFilters } from "@/features/recurrences-overview/schemas/list-recurrences.schema";
import type { Filter } from "@/types/url-filters.types";

export const RECURRENCE_SEARCH_PLACEHOLDER = "Buscar por nome";

/** Etiquetas de filtro do desktop, ao lado da busca. */
export const RECURRENCE_FILTERS: Filter<RecurrenceUrlFilters>[] = [
    {
        name: "direction",
        label: "Direção",
        icon: ArrowUpDown,
        allLabel: RECURRENCE_DIRECTION_FILTER_THEMES.ALL.label,
        options: [
            { value: "CREDIT", label: RECURRENCE_DIRECTION_FILTER_THEMES.CREDIT.label },
            { value: "DEBIT", label: RECURRENCE_DIRECTION_FILTER_THEMES.DEBIT.label },
        ],
    },
    {
        name: "active",
        label: "Status",
        icon: CircleDashed,
        allLabel: RECURRENCE_STATUS_FILTER_THEMES.ALL.label,
        options: [
            { value: "ACTIVE", label: RECURRENCE_STATUS_FILTER_THEMES.ACTIVE.label },
            { value: "OVERDUE", label: RECURRENCE_STATUS_FILTER_THEMES.OVERDUE.label },
            { value: "INACTIVE", label: RECURRENCE_STATUS_FILTER_THEMES.INACTIVE.label },
        ],
    },
    {
        name: "frequency",
        label: "Frequência",
        icon: Repeat,
        allLabel: "Todas",
        options: [
            { value: "WEEKLY", label: RECURRENCE_FREQUENCY_LABELS.WEEKLY },
            { value: "MONTHLY", label: RECURRENCE_FREQUENCY_LABELS.MONTHLY },
            { value: "YEARLY", label: RECURRENCE_FREQUENCY_LABELS.YEARLY },
        ],
    },
];
