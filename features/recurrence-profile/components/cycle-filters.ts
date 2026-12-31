import { CircleDashed } from "lucide-react";
import type { RecurrenceCycleFilters, RecurrenceCycleStatusFilter } from "@/features/recurrence-profile/schemas/recurrence-profile-search-params.schema";
import type { FilterOption, ResolvedFilter } from "@/types/url-filters.types";

const STATUS_OPTIONS: FilterOption<RecurrenceCycleStatusFilter>[] = [
    { value: "PENDING", label: "Pendentes" },
    { value: "PAID", label: "Pagos" },
    { value: "OVERDUE", label: "Atrasados" },
];

/** Situação dos ciclos como etiqueta da barra do desktop. */
export function resolveCycleStatusFilter(
    { status }: RecurrenceCycleFilters,
    onApply: (updates: Partial<RecurrenceCycleFilters>) => void,
): ResolvedFilter {
    const current = STATUS_OPTIONS.find(({ value }) => value === status);

    return {
        name: "status",
        label: "Situação",
        icon: CircleDashed,
        isActive: Boolean(current),
        text: current?.label ?? "Situação",
        value: status,
        onChange: (value) => onApply({ status: (value as RecurrenceCycleStatusFilter | undefined) ?? "ALL" }),
        options: STATUS_OPTIONS,
        allLabel: "Todas",
    };
}
