"use client";

import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { RESTORE_WALLET_DIALOG } from "@/domain/wallets/ui/messages";
import { ArchivedWalletsList } from "@/features/archived-wallets/blocks/archived-wallets-list";
import type { ArchivedWalletsViewProps } from "../types";

export default function ArchivedWalletsViewDesktop({ items, onRestore, restoreContext }: ArchivedWalletsViewProps) {
  return (
    <>
      <ArchivedWalletsList items={items} onRestore={onRestore} />
      <ConfirmDialogDesktop copy={RESTORE_WALLET_DIALOG} {...restoreContext} />
    </>
  );
}
