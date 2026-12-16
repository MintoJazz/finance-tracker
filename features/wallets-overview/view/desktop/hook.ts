"use client";

import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { useWalletsOverview } from "@/features/wallets-overview/hooks/use-wallets-overview";
import { usePaginationQueryParams } from "@/hooks/use-pagination-query-params";
import type { Page } from "@/types/pagination.types";
import type { WalletsOverviewDesktopProps } from "../types";

export function useWalletsOverviewDesktop(data: Page<WalletSummary>): WalletsOverviewDesktopProps {
  const base = useWalletsOverview();
  const { paginationContext } = usePaginationQueryParams();

  return { ...base, data, paginationContext };
}
