import { ArrowUpDown, CircleDashed, Shapes } from "lucide-react";
import type { PlannerGroup } from "@/features/agreements-planner/schemas/planner-group.schema";
import type { PlannerFilters } from "@/features/agreements-planner/schemas/planner-search-params.schema";
import type { Filter } from "@/types/url-filters.types";

/** Nome de cada grupo, na lista e no filtro. */
export const PLANNER_GROUP_LABELS: Record<PlannerGroup, string> = {
    ATTENTION: "Precisa de atenção",
    UPCOMING: "A vencer",
    DONE: "Concluídos",
};

export const PLANNER_SEARCH_PLACEHOLDER = "Buscar no período";

export const PLANNER_FILTERS: Filter<PlannerFilters>[] = [
    {
        name: "type",
        label: "Tipo",
        icon: Shapes,
        options: [
            { value: "RECURRENCE", label: "Recorrências" },
            { value: "INSTALLMENT", label: "Parcelamentos" },
            { value: "ONE_TIME", label: "Lançamentos marcados" },
            { value: "CARD_INVOICE", label: "Faturas" },
        ],
    },
    {
        name: "direction",
        label: "Direção",
        icon: ArrowUpDown,
        allLabel: "Todas",
        options: [
            { value: "DEBIT", label: "A pagar" },
            { value: "CREDIT", label: "A receber" },
        ],
    },
    {
        name: "group",
        label: "Situação",
        icon: CircleDashed,
        allLabel: "Todas",
        options: [
            { value: "ATTENTION", label: PLANNER_GROUP_LABELS.ATTENTION },
            { value: "UPCOMING", label: PLANNER_GROUP_LABELS.UPCOMING },
            { value: "DONE", label: PLANNER_GROUP_LABELS.DONE },
        ],
    },
];
