"use client";

import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { useGlobalActions } from "@/components/global-actions";
import { ARCHIVE_WALLET_DIALOG } from "@/domain/wallets/ui/messages";
import { WalletListDesktop } from "@/features/wallets-overview/blocks/wallet-list/desktop";
import { WALLETS_OVERVIEW_COMMANDS } from "@/features/wallets-overview/commands/overview";
import type { WalletsOverviewDesktopProps } from "../types";

export default function WalletsOverviewViewDesktop({
  list,
  commandContext,
  archiveContext,
}: WalletsOverviewDesktopProps) {
  useGlobalActions(WALLETS_OVERVIEW_COMMANDS, { context: commandContext });

  return (
    <div className="mx-auto flex w-full max-w-[816px] flex-col gap-5 px-6 py-4">
      <WalletListDesktop list={list} />
      <ConfirmDialogDesktop copy={ARCHIVE_WALLET_DIALOG} {...archiveContext} />
    </div>
  );
}
