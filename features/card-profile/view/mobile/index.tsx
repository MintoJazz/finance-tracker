"use client";

import { ConfirmDialogMobile } from "@/components/confirm-dialog/mobile";
import { useGlobalActions } from "@/components/global-actions";
import { ARCHIVE_CARD_DIALOG, RESTORE_CARD_DIALOG } from "@/domain/cards/ui/messages";
import { CLEAR_INVOICE_AMOUNT_DIALOG } from "@/domain/cycles/ui/messages";
import { CardInvoiceMobile } from "@/features/card-profile/blocks/invoice/mobile";
import { CardProfileCard } from "@/features/card-profile/blocks/profile-card";
import { CARD_PROFILE_COMMANDS } from "@/features/card-profile/commands/profile";
import type { CardProfileMobileProps } from "../types";

export default function CardProfileViewMobile({
  profile,
  invoice,
  commandContext,
  archiveContext,
  restoreContext,
  clearAmountContext,
}: CardProfileMobileProps) {
  useGlobalActions(CARD_PROFILE_COMMANDS, { context: commandContext });

  return (
    <div className="flex w-full flex-col pb-12">
      <div className="w-full">
        <CardProfileCard profile={profile} className="rounded-t-none border-0 shadow-none pb-2" />
      </div>
      <div className="w-full">
        <CardInvoiceMobile invoice={invoice} />
      </div>
      <ConfirmDialogMobile copy={ARCHIVE_CARD_DIALOG} {...archiveContext} />
      <ConfirmDialogMobile copy={RESTORE_CARD_DIALOG} {...restoreContext} />
      <ConfirmDialogMobile copy={CLEAR_INVOICE_AMOUNT_DIALOG} {...clearAmountContext} />
    </div>
  );
}
