"use client";

import { toast } from "@/components/ui/toast";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { listInstallmentsAction } from "@/features/installments-overview/actions/list-installments.action";
import { useInstallmentFilters } from "@/features/installments-overview/hooks/use-installment-filters";
import { useInstallmentsOverview } from "@/features/installments-overview/hooks/use-installments-overview";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import type { Page } from "@/types/pagination.types";
import type { InstallmentsOverviewMobileProps } from "../types";

export function useInstallmentsOverviewMobile(data: Page<InstallmentSummary>): InstallmentsOverviewMobileProps {
    const { list, ...base } = useInstallmentsOverview();
    const filterContext = useInstallmentFilters();

    const { items, unfilteredTotal, hasMore, isLoadingMore, sentinelRef } = useInfiniteScroll({
        data,
        fetchNextPage: async (pageRequest) => {
            const result = await listInstallmentsAction({ pageRequest, filters: filterContext.filters });

            if (!result.success) {
                console.error("[useInstallmentsOverviewMobile] Falha ao carregar mais parcelamentos:", result.error);
                toast.add({
                    type: "error",
                    title: "Erro ao carregar parcelamentos",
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
