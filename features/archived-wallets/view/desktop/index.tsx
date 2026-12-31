"use client";

import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { RESTORE_WALLET_DIALOG } from "@/domain/wallets/ui/messages";
import { ArchivedWalletList } from "@/features/archived-wallets/components/archived-wallet-list";
import { EmptyArchivedWallets } from "@/features/archived-wallets/components/empty-archived-wallets";
import type { ArchivedWalletsViewProps } from "../types";

export default function ArchivedWalletsViewDesktop({ list, restoreContext }: ArchivedWalletsViewProps) {
  return (
    <>
      {list.items.length > 0 ? <ArchivedWalletList {...list} /> : <EmptyArchivedWallets />}
      <ConfirmDialogDesktop copy={RESTORE_WALLET_DIALOG} {...restoreContext} />
    </>
  );
}
