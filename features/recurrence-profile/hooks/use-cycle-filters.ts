"use client";

import { useCallback, useMemo, useOptimistic, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useUnsavedGuard } from "@/components/side-drawer";
import { Calendar, CircleDashed, EyeOff } from "lucide-react";
import { format, parseISO } from "date-fns";
import type { DateRange } from "react-day-picker";
import type { FilterBadgeOption } from "@/components/filter-badges-carousel";
import { shiftCivilRange } from "@/lib/civil-date";
import { formatCivilDate } from "@/lib/formatters";
import type { MacroHorizonInfo } from "@/domain/cycles/models/cycle-horizon.schema";
import {
    RecurrenceCycleFiltersSchema,
    type RecurrenceCycleFilters,
    type RecurrenceCycleStatusFilter,
} from "@/features/recurrence-profile/schemas/recurrence-profile-search-params.schema";

export type RecurrenceCycleFilterBadgeKey = "status" | "includeProjected" | "period";

const STATUS_LABELS: Record<RecurrenceCycleStatusFilter, string> = {
    ALL: "Todos",
    PENDING: "Pendentes",
    PAID: "Pagos",
    OVERDUE: "Atrasados",
};

export interface UseRecurrenceCycleFiltersReturn {
    filters: RecurrenceCycleFilters;
    activeFilterCount: number;
    hasAnyFilter: boolean;
    activeFilterBadges: FilterBadgeOption<RecurrenceCycleFilterBadgeKey>[];
    dateRange: DateRange | undefined;
    applyFilters: (newFilters: Partial<RecurrenceCycleFilters>) => void;
    onSelectDateRange: (range: DateRange | undefined) => void;
    onResetDateRange: () => void;
    onNavigateOffset: (targetOffset: number) => void;
    onPrevHorizon: (horizon: MacroHorizonInfo) => void;
    onNextHorizon: (horizon: MacroHorizonInfo) => void;
    clearFilters: () => void;
    isPending: boolean;
}

export function useRecurrenceCycleFilters({ basePath }: { basePath: string }): UseRecurrenceCycleFiltersReturn {
    const router = useRouter();
    const guard = useUnsavedGuard();
    const urlParams = useSearchParams();

    const [isPending, startTransition] = useTransition();
    // A URL só muda quando o servidor responde. Até lá vale a última escolha, para a etiqueta reagir na hora
    // e uma segunda escolha não apagar a primeira.
    const [query, setQuery] = useOptimistic(urlParams.toString());
    const searchParams = useMemo(() => new URLSearchParams(query), [query]);
    const navigate = useCallback(
        (params: URLSearchParams) => {
            const qs = params.toString();
            // Grava na página, não no endereço do drawer aberto sobre ela.
            guard(() =>
                startTransition(() => {
                    setQuery(qs);
                    router.replace(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
                })
            );
        },
        [basePath, guard, router, setQuery]
    );

    // A URL dirige o servidor; aqui só se lê o que ela diz, com a mesma validação da page.
    const filters = useMemo<RecurrenceCycleFilters>(
        () => RecurrenceCycleFiltersSchema.parse(Object.fromEntries(searchParams)),
        [searchParams]
    );

    const dateRange = useMemo<DateRange | undefined>(() => {
        if (!filters.from) return undefined;
        const fromDate = parseISO(filters.from);
        if (Number.isNaN(fromDate.getTime())) return undefined;
        const toDate = filters.to ? parseISO(filters.to) : undefined;
        return {
            from: fromDate,
            to: toDate && !Number.isNaN(toDate.getTime()) ? toDate : undefined,
        };
    }, [filters.from, filters.to]);

    const activeFilterCount = useMemo(() => {
        let count = 0;
        if (filters.status && filters.status !== "ALL") count++;
        if (!filters.includeProjected) count++;
        if (filters.from && filters.to) count++;
        return count;
    }, [filters.status, filters.includeProjected, filters.from, filters.to]);

    const hasAnyFilter = useMemo(
        () => activeFilterCount > 0,
        [activeFilterCount]
    );

    const applyFilters = useCallback(
        (newFilters: Partial<RecurrenceCycleFilters>) => {
            const params = new URLSearchParams(searchParams.toString());

            if ("status" in newFilters) {
                if (newFilters.status && newFilters.status !== "ALL") {
                    params.set("status", newFilters.status);
                } else {
                    params.delete("status");
                }
            }

            if ("includeProjected" in newFilters) {
                if (newFilters.includeProjected === false) {
                    params.set("includeProjected", "false");
                } else {
                    params.delete("includeProjected");
                }
            }

            if ("offset" in newFilters) {
                if (newFilters.offset !== undefined && newFilters.offset !== 0) {
                    params.set("offset", String(newFilters.offset));
                } else {
                    params.delete("offset");
                }
            }

            if ("from" in newFilters) {
                if (newFilters.from) {
                    params.set("from", newFilters.from);
                } else {
                    params.delete("from");
                }
            }

            if ("to" in newFilters) {
                if (newFilters.to) {
                    params.set("to", newFilters.to);
                } else {
                    params.delete("to");
                }
            }
            navigate(params);
        },
        [navigate, searchParams]
    );

    const onSelectDateRange = useCallback(
        (range: DateRange | undefined) => {
            const params = new URLSearchParams(searchParams.toString());
            if (range?.from && range?.to) {
                params.set("from", format(range.from, "yyyy-MM-dd"));
                params.set("to", format(range.to, "yyyy-MM-dd"));
                params.delete("offset");
            } else {
                params.delete("from");
                params.delete("to");
            }
            navigate(params);
        },
        [navigate, searchParams]
    );

    const onResetDateRange = useCallback(() => {
        const params = new URLSearchParams(searchParams.toString());
        params.delete("from");
        params.delete("to");
        navigate(params);
    }, [navigate, searchParams]);

    const onNavigateOffset = useCallback(
        (targetOffset: number) => {
            const params = new URLSearchParams(searchParams.toString());
            if (targetOffset !== 0) {
                params.set("offset", String(targetOffset));
            } else {
                params.delete("offset");
            }
            params.delete("from");
            params.delete("to");
            navigate(params);
        },
        [navigate, searchParams]
    );

    const onPrevHorizon = useCallback(
        (horizon: MacroHorizonInfo) => {
            if (horizon.isCustom && filters.from && filters.to) {
                const { from, to } = shiftCivilRange({ from: filters.from, to: filters.to }, -1);
                const params = new URLSearchParams(searchParams.toString());
                params.set("from", from);
                params.set("to", to);
                params.delete("offset");
                navigate(params);
            } else {
                onNavigateOffset(horizon.prevOffset);
            }
        },
        [filters.from, filters.to, onNavigateOffset, navigate, searchParams]
    );

    const onNextHorizon = useCallback(
        (horizon: MacroHorizonInfo) => {
            if (horizon.isCustom && filters.from && filters.to) {
                const { from, to } = shiftCivilRange({ from: filters.from, to: filters.to }, 1);
                const params = new URLSearchParams(searchParams.toString());
                params.set("from", from);
                params.set("to", to);
                params.delete("offset");
                navigate(params);
            } else {
                onNavigateOffset(horizon.nextOffset);
            }
        },
        [filters.from, filters.to, onNavigateOffset, navigate, searchParams]
    );

    const clearFilters = useCallback(() => {
        const params = new URLSearchParams(searchParams.toString());
        params.delete("status");
        params.delete("includeProjected");
        params.delete("from");
        params.delete("to");

        navigate(params);
    }, [navigate, searchParams]);

    const activeFilterBadges = useMemo<
        FilterBadgeOption<RecurrenceCycleFilterBadgeKey>[]
    >(() => {
        const badges: FilterBadgeOption<RecurrenceCycleFilterBadgeKey>[] = [];

        if (filters.from && filters.to) {
            badges.push({
                key: "period",
                icon: Calendar,
                label: `${formatCivilDate(filters.from)} – ${formatCivilDate(filters.to)}`,
                onRemove: onResetDateRange,
            });
        }

        if (filters.status && filters.status !== "ALL") {
            badges.push({
                key: "status",
                icon: CircleDashed,
                label: STATUS_LABELS[filters.status],
                onRemove: () => applyFilters({ status: "ALL" }),
            });
        }

        if (!filters.includeProjected) {
            badges.push({
                key: "includeProjected",
                icon: EyeOff,
                label: "Sem projetadas",
                onRemove: () => applyFilters({ includeProjected: true }),
            });
        }

        return badges;
    }, [filters.from, filters.to, filters.status, filters.includeProjected, onResetDateRange, applyFilters]);

    return {
        filters,
        activeFilterCount,
        hasAnyFilter,
        activeFilterBadges,
        dateRange,
        applyFilters,
        onSelectDateRange,
        onResetDateRange,
        onNavigateOffset,
        onPrevHorizon,
        onNextHorizon,
        clearFilters,
        isPending,
    };
}
