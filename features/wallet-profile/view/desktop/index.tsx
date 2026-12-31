"use client";

import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { useGlobalActions } from "@/components/global-actions";
import { ARCHIVE_WALLET_DIALOG, RESTORE_WALLET_DIALOG } from "@/domain/wallets/ui/messages";
import { WalletProfileHeader } from "@/features/wallet-profile/blocks/profile-header/desktop";
import { WalletStatementDesktop } from "@/features/wallet-profile/blocks/statement/desktop";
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
    <div className="mx-auto flex w-full max-w-[816px] min-w-0 flex-col gap-5 px-6 py-4">
      <WalletProfileHeader profile={profile} />
      <WalletStatementDesktop statement={statement} />
      <ConfirmDialogDesktop copy={ARCHIVE_WALLET_DIALOG} {...archiveContext} />
      <ConfirmDialogDesktop copy={RESTORE_WALLET_DIALOG} {...restoreContext} />
    </div>
  );
}
