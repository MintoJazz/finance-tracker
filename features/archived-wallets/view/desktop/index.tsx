"use client";

import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { Card } from "@/components/ui/card";
import { WalletMobileList } from "@/domain/wallets/ui/blocks/wallet-mobile-list";
import { RESTORE_WALLET_DIALOG } from "@/domain/wallets/ui/messages";
import { ARCHIVED_WALLET_COMMANDS } from "@/features/archived-wallets/commands/list";
import { EmptyArchivedWallets } from "@/features/archived-wallets/components/empty-archived-wallets";
import type { ArchivedWalletsViewProps } from "../types";

export default function ArchivedWalletsViewDesktop({ list, restoreContext }: ArchivedWalletsViewProps) {
  return (
    <>
      <WalletMobileList
        {...list}
        actions={ARCHIVED_WALLET_COMMANDS}
        empty={<EmptyArchivedWallets />}
        wrap={(rows) => <Card className="overflow-hidden p-0">{rows}</Card>}
      />
      <ConfirmDialogDesktop copy={RESTORE_WALLET_DIALOG} {...restoreContext} />
    </>
  );
}
