"use client";

import { useMemo } from "react";
import { useItemPanel } from "@/components/side-drawer";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { useWalletsOverview } from "@/features/wallets-overview/hooks/use-wallets-overview";
import type { WalletsOverviewDesktopProps } from "@/features/wallets-overview/view/types";
import { usePaginationQueryParams } from "@/hooks/use-pagination-query-params";
import { WALLETS_HREF, walletPanelHref } from "@/lib/routes";
import type { Page } from "@/types/pagination.types";

/** No desktop, ver uma carteira abre o painel ao lado da lista, em vez da página. */
export function useWalletsOverviewDesktop(data: Page<WalletSummary>): WalletsOverviewDesktopProps {
  const { list, commandContext, archiveContext } = useWalletsOverview();
  const { openPanel, isInPanel } = useItemPanel({ listHref: WALLETS_HREF, panelHref: walletPanelHref });
  const { paginationContext } = usePaginationQueryParams({ basePath: WALLETS_HREF });

  const context = useMemo(() => ({ ...list.context, onView: openPanel }), [list.context, openPanel]);

  return {
    list: { ...list, context, data, isInPanel, paginationContext },
    commandContext,
    archiveContext,
  };
}
