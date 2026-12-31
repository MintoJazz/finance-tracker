"use client";

import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { useGlobalActions } from "@/components/global-actions";
import { ARCHIVE_CARD_DIALOG, RESTORE_CARD_DIALOG } from "@/domain/cards/ui/messages";
import { CardInvoiceDesktop, CardInvoiceFiltersDesktop } from "@/features/card-profile/blocks/invoice/desktop";
import { CardProfileCard } from "@/features/card-profile/blocks/profile-card";
import { CARD_PROFILE_COMMANDS } from "@/features/card-profile/commands/profile";
import type { CardProfileDesktopProps } from "../types";

export default function CardProfileViewDesktop({
  profile,
  invoice,
  commandContext,
  archiveContext,
  restoreContext,
}: CardProfileDesktopProps) {
  useGlobalActions(CARD_PROFILE_COMMANDS, { context: commandContext });

  return (
    <div className="w-full max-w-5xl lg:max-w-6xl mx-auto flex flex-col gap-5 p-4 md:p-6 lg:p-8 lg:py-2 min-w-0">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_290px] xl:grid-cols-[minmax(0,1fr)_310px] items-start gap-6 w-full min-w-0">
        <main className="min-w-0 w-full flex flex-col gap-3.5">
          <CardInvoiceDesktop invoice={invoice} />
        </main>
        <aside className="w-full flex flex-col gap-5 lg:sticky lg:top-20 min-w-0">
          <CardProfileCard profile={profile}>
            <CardInvoiceFiltersDesktop invoice={invoice} />
          </CardProfileCard>
        </aside>
      </div>

      <ConfirmDialogDesktop copy={ARCHIVE_CARD_DIALOG} {...archiveContext} />
      <ConfirmDialogDesktop copy={RESTORE_CARD_DIALOG} {...restoreContext} />
    </div>
  );
}
