"use client";

import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { ARCHIVE_WALLET_MESSAGES } from "@/domain/wallets/ui/messages";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { archiveWalletAction } from "@/features/archive-wallet/actions/archive-wallet.action";
import type { WalletListBaseSlice } from "@/features/wallets-overview/blocks/wallet-list/types";
import type {
  WalletListCommandContext,
  WalletsOverviewCommandContext,
} from "@/features/wallets-overview/commands/types";
import { useConfirmAction } from "@/hooks/use-confirm-action";
import { useModalHref } from "@/hooks/use-modal-href";
import { useOverviewFilters } from "@/hooks/use-overview-filters";
import { WALLETS_HREF, walletHref } from "@/lib/routes";
import { useUnsavedGuard } from "@/components/side-drawer";

const archive = (wallet: WalletSummary) => archiveWalletAction({ id: wallet.id });

/** O que desktop e mobile têm em comum: busca, comandos e confirmação de arquivar. */
export function useWalletsOverview() {
  const router = useRouter();
  const modalHref = useModalHref();
  const guard = useUnsavedGuard();
  const { debouncedSearch, filterContext } = useOverviewFilters({ basePath: WALLETS_HREF, guard });

  const { context: archiveContext, open: onArchive } = useConfirmAction<WalletSummary>({
    action: archive,
    messages: ARCHIVE_WALLET_MESSAGES,
  });

  const overviewCommandContext = useMemo<WalletsOverviewCommandContext>(
    () => ({ createHref: modalHref(`${WALLETS_HREF}/create`), archivedHref: modalHref(`${WALLETS_HREF}/archived`) }),
    [modalHref],
  );

  const listCommandContext = useMemo<WalletListCommandContext>(
    () => ({
      onView: (wallet) => router.push(walletHref(wallet.id)),
      editHref: (wallet) => modalHref(`${walletHref(wallet.id)}/edit`),
      onArchive,
    }),
    [router, modalHref, onArchive],
  );

  const list: WalletListBaseSlice = {
    searchProps: filterContext.searchProps,
    context: listCommandContext,
  };

  return { debouncedSearch, list, commandContext: overviewCommandContext, archiveContext };
}

export type WalletsOverviewBase = Omit<ReturnType<typeof useWalletsOverview>, "debouncedSearch">;
