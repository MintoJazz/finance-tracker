"use client";

import { useMemo } from "react";
import type { WalletDetails } from "@/domain/wallets/models/wallet-details.schema";
import { ARCHIVE_WALLET_MESSAGES, RESTORE_WALLET_MESSAGES } from "@/domain/wallets/ui/messages";
import { archiveWalletAction } from "@/features/archive-wallet/actions/archive-wallet.action";
import { restoreWalletAction } from "@/features/restore-wallet/actions/restore-wallet.action";
import type { WalletPanelCommandContext } from "@/features/wallet-panel/commands/types";
import { useConfirmAction } from "@/hooks/use-confirm-action";
import { useModalHref } from "@/hooks/use-modal-href";
import { useRouteModal } from "@/hooks/use-route-modal";
import { WALLETS_HREF, walletHref, walletPanelHref } from "@/lib/routes";

const archive = (wallet: WalletDetails) => archiveWalletAction({ id: wallet.id });
const restore = (wallet: WalletDetails) => restoreWalletAction({ id: wallet.id });

export function useWalletPanel(wallet: WalletDetails) {
  const modalHref = useModalHref();
  // Fecha para a lista: o histórico pode ter outro drawer antes deste.
  const drawer = useRouteModal({ closeTo: modalHref(WALLETS_HREF) });

  const { context: archiveContext, open: onArchive } = useConfirmAction<WalletDetails>({
    action: archive,
    messages: ARCHIVE_WALLET_MESSAGES,
  });
  const { context: restoreContext, open: onRestore } = useConfirmAction<WalletDetails>({
    action: restore,
    messages: RESTORE_WALLET_MESSAGES,
  });

  const commandContext = useMemo<WalletPanelCommandContext>(
    () => ({
      item: wallet,
      pageHref: walletHref(wallet.id),
      editHref: modalHref(`${walletPanelHref(wallet.id)}/edit`),
      onArchive,
      onRestore,
    }),
    [wallet, modalHref, onArchive, onRestore],
  );

  return { drawer, commandContext, archiveContext, restoreContext };
}
