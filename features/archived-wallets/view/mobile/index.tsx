"use client";

import { ConfirmDialogMobile } from "@/components/confirm-dialog/mobile";
import { RESTORE_WALLET_DIALOG } from "@/domain/wallets/ui/messages";
import { ArchivedWalletsList } from "@/features/archived-wallets/blocks/archived-wallets-list";
import type { ArchivedWalletsViewProps } from "../types";

export default function ArchivedWalletsViewMobile({ items, onRestore, restoreContext }: ArchivedWalletsViewProps) {
  return (
    <>
      <ArchivedWalletsList items={items} onRestore={onRestore} />
      <ConfirmDialogMobile copy={RESTORE_WALLET_DIALOG} {...restoreContext} />
    </>
  );
}
