"use client";

import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { RESTORE_WALLET_MESSAGES } from "@/domain/wallets/ui/messages";
import type { ArchivedWalletsViewProps } from "@/features/archived-wallets/view/types";
import { restoreWalletAction } from "@/features/restore-wallet/actions/restore-wallet.action";
import { useMemo } from "react";
import { useConfirmAction } from "@/hooks/use-confirm-action";

const restore = (wallet: WalletSummary) => restoreWalletAction({ id: wallet.id });

/** Desktop e mobile só diferem no diálogo: os dois usam este hook. */
export function useArchivedWallets(items: WalletSummary[]): ArchivedWalletsViewProps {
  const { context: restoreContext, open: onRestore } = useConfirmAction<WalletSummary>({
    action: restore,
    messages: RESTORE_WALLET_MESSAGES,
  });

  const context = useMemo(() => ({ onRestore }), [onRestore]);

  return { list: { items, context }, restoreContext };
}
