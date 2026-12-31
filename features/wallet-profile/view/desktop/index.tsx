"use client";

import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { useGlobalActions } from "@/components/global-actions";
import { ARCHIVE_WALLET_DIALOG, RESTORE_WALLET_DIALOG } from "@/domain/wallets/ui/messages";
import { WalletProfileCard } from "@/features/wallet-profile/blocks/profile-card";
import {
  WalletStatementDesktop,
  WalletStatementFiltersDesktop,
} from "@/features/wallet-profile/blocks/statement/desktop";
import { WALLET_PROFILE_COMMANDS } from "@/features/wallet-profile/commands/profile";
import type { WalletProfileDesktopProps } from "../types";

export default function WalletProfileViewDesktop({
  profile,
  statement,
  commandContext,
  archiveContext,
  restoreContext,
}: WalletProfileDesktopProps) {
  useGlobalActions(WALLET_PROFILE_COMMANDS, { context: commandContext });

  return (
    <div className="w-full max-w-5xl lg:max-w-6xl mx-auto flex flex-col gap-5 p-4 md:p-6 lg:p-8 lg:py-2 min-w-0">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_290px] xl:grid-cols-[minmax(0,1fr)_310px] items-start gap-6 w-full min-w-0">
        <WalletStatementDesktop statement={statement} />
        <aside className="w-full flex flex-col gap-5 lg:sticky lg:top-20 min-w-0">
          <WalletProfileCard profile={profile}>
            <WalletStatementFiltersDesktop statement={statement} />
          </WalletProfileCard>
        </aside>
      </div>

      <ConfirmDialogDesktop copy={ARCHIVE_WALLET_DIALOG} {...archiveContext} />
      <ConfirmDialogDesktop copy={RESTORE_WALLET_DIALOG} {...restoreContext} />
    </div>
  );
}
