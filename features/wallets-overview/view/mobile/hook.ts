"use client";

import { toast } from "@/components/ui/toast";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { listWalletsAction } from "@/features/wallets-overview/actions/list-wallets.action";
import { useWalletsOverview } from "@/features/wallets-overview/hooks/use-wallets-overview";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import type { Page } from "@/types/pagination.types";
import type { WalletsOverviewMobileProps } from "../types";

export function useWalletsOverviewMobile(data: Page<WalletSummary>): WalletsOverviewMobileProps {
  const { debouncedSearch, ...base } = useWalletsOverview();

  const { items, unfilteredTotal, hasMore, isLoadingMore, sentinelRef } = useInfiniteScroll({
    data,
    fetchNextPage: async (pageRequest) => {
      const result = await listWalletsAction({
        pageRequest,
        search: debouncedSearch || undefined,
      });

      if (!result.success) {
        console.error("[useWalletsOverviewMobile] Falha ao carregar mais carteiras:", result.error);
        toast.add({
          type: "error",
          title: "Erro ao carregar carteiras",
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
