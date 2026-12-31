"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useMemo } from "react";
import { useIsRepeatedNavigation, useUnsavedGuard } from "@/components/side-drawer";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { useWalletsOverview } from "@/features/wallets-overview/hooks/use-wallets-overview";
import type { WalletsOverviewDesktopProps } from "@/features/wallets-overview/view/types";
import { useModalHref } from "@/hooks/use-modal-href";
import { usePaginationQueryParams } from "@/hooks/use-pagination-query-params";
import { WALLETS_HREF, walletPanelHref } from "@/lib/routes";
import type { Page } from "@/types/pagination.types";

/** No desktop, ver uma carteira abre o painel ao lado da lista, em vez da página. */
export function useWalletsOverviewDesktop(data: Page<WalletSummary>): WalletsOverviewDesktopProps {
  const router = useRouter();
  const pathname = usePathname();
  const modalHref = useModalHref();
  const guard = useUnsavedGuard();
  const isRepeated = useIsRepeatedNavigation();
  const { list, commandContext, archiveContext } = useWalletsOverview();
  const { paginationContext } = usePaginationQueryParams({ basePath: WALLETS_HREF });

  const isInPanel = useCallback(
    (wallet: WalletSummary) => pathname.startsWith(walletPanelHref(wallet.id)),
    [pathname],
  );

  const context = useMemo(
    () => ({
      ...list.context,
      onView: (wallet: WalletSummary) => {
        const panelHref = walletPanelHref(wallet.id);
        if (pathname === panelHref) return;
        // Com outro drawer aberto, a carteira toma o lugar dele, também no histórico.
        const navigate = pathname === WALLETS_HREF ? router.push : router.replace;
        const href = modalHref(panelHref);
        guard(() => {
          if (!isRepeated(href)) navigate(href);
        });
      },
    }),
    [list.context, pathname, router, modalHref, guard, isRepeated],
  );

  return {
    list: { ...list, context, data, isInPanel, paginationContext },
    commandContext,
    archiveContext,
  };
}
