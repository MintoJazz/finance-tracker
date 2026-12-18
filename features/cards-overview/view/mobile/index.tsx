"use client";

import { ConfirmDialogMobile } from "@/components/confirm-dialog/mobile";
import { useGlobalActions } from "@/components/global-actions";
import { ARCHIVE_CARD_DIALOG } from "@/domain/cards/ui/messages";
import { CardListMobile } from "@/features/cards-overview/blocks/card-list/mobile";
import { CARDS_OVERVIEW_COMMANDS } from "@/features/cards-overview/commands/overview";
import type { CardsOverviewMobileProps } from "../types";

export default function CardsOverviewViewMobile({
  list,
  commandContext,
  archiveContext,
}: CardsOverviewMobileProps) {
  useGlobalActions(CARDS_OVERVIEW_COMMANDS, { context: commandContext });

  return (
    <div className="flex w-full flex-col gap-3 py-4 pb-12">
      <CardListMobile list={list} />
      <ConfirmDialogMobile copy={ARCHIVE_CARD_DIALOG} {...archiveContext} />
    </div>
  );
}
