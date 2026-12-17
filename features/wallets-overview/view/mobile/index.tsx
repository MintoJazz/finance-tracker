"use client";

import { ConfirmDialogMobile } from "@/components/confirm-dialog/mobile";
import { useGlobalActions } from "@/components/global-actions";
import { ARCHIVE_WALLET_DIALOG } from "@/domain/wallets/ui/messages";
import { WalletListMobile } from "@/features/wallets-overview/blocks/wallet-list/mobile";
import { WALLETS_OVERVIEW_COMMANDS } from "@/features/wallets-overview/commands/overview";
import type { WalletsOverviewMobileProps } from "../types";

export default function WalletsOverviewViewMobile({
  list,
  commandContext,
  archiveContext,
}: WalletsOverviewMobileProps) {
  useGlobalActions(WALLETS_OVERVIEW_COMMANDS, { context: commandContext });

  return (
    <div className="flex w-full flex-col gap-3 py-4 pb-12">
      <WalletListMobile list={list} />
      <ConfirmDialogMobile copy={ARCHIVE_WALLET_DIALOG} {...archiveContext} />
    </div>
  );
}
