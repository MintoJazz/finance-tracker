"use client";

import { toast } from "@/components/ui/toast";
import type { CardSummary } from "@/domain/cards/models/card.schema";
import { listCardsAction } from "@/features/cards-overview/actions/list-cards.action";
import { useCardsOverview } from "@/features/cards-overview/hooks/use-cards-overview";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import type { Page } from "@/types/pagination.types";
import type { CardsOverviewMobileProps } from "../types";

export function useCardsOverviewMobile(data: Page<CardSummary>): CardsOverviewMobileProps {
  const { debouncedSearch, ...base } = useCardsOverview();

  const { items, unfilteredTotal, hasMore, isLoadingMore, sentinelRef } = useInfiniteScroll({
    data,
    fetchNextPage: async (pageRequest) => {
      const result = await listCardsAction({
        pageRequest,
        search: debouncedSearch || undefined,
      });

      if (!result.success) {
        console.error("[useCardsOverviewMobile] Falha ao carregar mais cartões:", result.error);
        toast.add({
          type: "error",
          title: "Erro ao carregar cartões",
          description: result.error,
          priority: "high",
        });
        return null;
      }

      return result.data;
    },
  });

  return { ...base, list: { ...base.list, items, unfilteredTotal, hasMore, isLoadingMore, sentinelRef } };
}
