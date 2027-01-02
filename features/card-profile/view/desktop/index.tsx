"use client";

import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { useGlobalActions } from "@/components/global-actions";
import { ARCHIVE_CARD_DIALOG, RESTORE_CARD_DIALOG } from "@/domain/cards/ui/messages";
import { CLEAR_INVOICE_AMOUNT_DIALOG } from "@/domain/cycles/ui/messages";
import { CardInvoiceDesktop } from "@/features/card-profile/blocks/invoice/desktop";
import { CardProfileHeader } from "@/features/card-profile/blocks/profile-header/desktop";
import { CARD_PROFILE_COMMANDS } from "@/features/card-profile/commands/profile";
import type { CardProfileDesktopProps } from "../types";

export default function CardProfileViewDesktop({
  profile,
  invoice,
  commandContext,
  archiveContext,
  restoreContext,
  clearAmountContext,
}: CardProfileDesktopProps) {
  useGlobalActions(CARD_PROFILE_COMMANDS, { context: commandContext });

  return (
    <div className="mx-auto flex w-full max-w-[816px] min-w-0 flex-col gap-5 px-6 py-4">
      <CardProfileHeader profile={profile} />
      <CardInvoiceDesktop invoice={invoice} />
      <ConfirmDialogDesktop copy={ARCHIVE_CARD_DIALOG} {...archiveContext} />
      <ConfirmDialogDesktop copy={RESTORE_CARD_DIALOG} {...restoreContext} />
      <ConfirmDialogDesktop copy={CLEAR_INVOICE_AMOUNT_DIALOG} {...clearAmountContext} />
    </div>
  );
}
