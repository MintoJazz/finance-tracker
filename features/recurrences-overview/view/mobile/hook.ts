"use client";

import { toast } from "@/components/ui/toast";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import { listRecurrencesAction } from "@/features/recurrences-overview/actions/list-recurrences.action";
import { useRecurrenceFilters } from "@/features/recurrences-overview/hooks/use-recurrence-filters";
import { useRecurrencesOverview } from "@/features/recurrences-overview/hooks/use-recurrences-overview";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import type { Page } from "@/types/pagination.types";
import type { RecurrencesOverviewMobileProps } from "../types";

export function useRecurrencesOverviewMobile(data: Page<RecurrenceSummary>): RecurrencesOverviewMobileProps {
    const { list, ...base } = useRecurrencesOverview();
    const filterContext = useRecurrenceFilters();

    const { items, unfilteredTotal, hasMore, isLoadingMore, sentinelRef } = useInfiniteScroll({
        data,
        fetchNextPage: async (pageRequest) => {
            const result = await listRecurrencesAction({ pageRequest, filters: filterContext.filters });

            if (!result.success) {
                console.error("[useRecurrencesOverviewMobile] Falha ao carregar mais recorrências:", result.error);
                toast.add({
                    type: "error",
                    title: "Erro ao carregar recorrências",
                    description: result.error,
                    priority: "high",
                });
                return null;
            }

            return result.data;
        },
    });

    return { ...base, list: { ...list, filterContext, items, unfilteredTotal, hasMore, isLoadingMore, sentinelRef } };
}
