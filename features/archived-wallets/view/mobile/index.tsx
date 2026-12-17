"use client";

import { ConfirmDialogMobile } from "@/components/confirm-dialog/mobile";
import { Card } from "@/components/ui/card";
import { WalletMobileList } from "@/domain/wallets/ui/blocks/wallet-mobile-list";
import { RESTORE_WALLET_DIALOG } from "@/domain/wallets/ui/messages";
import { ARCHIVED_WALLET_COMMANDS } from "@/features/archived-wallets/commands/list";
import { EmptyArchivedWallets } from "@/features/archived-wallets/components/empty-archived-wallets";
import type { ArchivedWalletsViewProps } from "../types";

export default function ArchivedWalletsViewMobile({ list, restoreContext }: ArchivedWalletsViewProps) {
  return (
    <>
      <WalletMobileList
        {...list}
        actions={ARCHIVED_WALLET_COMMANDS}
        empty={<EmptyArchivedWallets />}
        wrap={(rows) => <Card className="overflow-hidden p-0">{rows}</Card>}
      />
      <ConfirmDialogMobile copy={RESTORE_WALLET_DIALOG} {...restoreContext} />
    </>
  );
}
