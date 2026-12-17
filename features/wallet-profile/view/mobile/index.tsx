"use client";

import { ConfirmDialogMobile } from "@/components/confirm-dialog/mobile";
import { useGlobalActions } from "@/components/global-actions";
import { ARCHIVE_WALLET_DIALOG, RESTORE_WALLET_DIALOG } from "@/domain/wallets/ui/messages";
import { WalletProfileCard } from "@/features/wallet-profile/blocks/profile-card";
import { WalletStatementMobile } from "@/features/wallet-profile/blocks/statement/mobile";
import { WALLET_PROFILE_COMMANDS } from "@/features/wallet-profile/commands/profile";
import type { WalletProfileMobileProps } from "../types";

export default function WalletProfileViewMobile({
  profile,
  statement,
  commandContext,
  archiveContext,
  restoreContext,
}: WalletProfileMobileProps) {
  useGlobalActions(WALLET_PROFILE_COMMANDS, { context: commandContext });

  return (
    <div className="flex w-full flex-col gap-4 pb-12">
      <div className="w-full">
        <WalletProfileCard profile={profile} className="rounded-t-none border-0 shadow-none pb-2" />
      </div>
      <WalletStatementMobile statement={statement} />
      <ConfirmDialogMobile copy={ARCHIVE_WALLET_DIALOG} {...archiveContext} />
      <ConfirmDialogMobile copy={RESTORE_WALLET_DIALOG} {...restoreContext} />
    </div>
  );
}
