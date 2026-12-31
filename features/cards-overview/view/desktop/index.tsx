"use client";

import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { useGlobalActions } from "@/components/global-actions";
import { ARCHIVE_CARD_DIALOG } from "@/domain/cards/ui/messages";
import { CardListDesktop } from "@/features/cards-overview/blocks/card-list/desktop";
import { CARDS_OVERVIEW_COMMANDS } from "@/features/cards-overview/commands/overview";
import type { CardsOverviewDesktopProps } from "../types";

export default function CardsOverviewViewDesktop({
  list,
  commandContext,
  archiveContext,
}: CardsOverviewDesktopProps) {
  useGlobalActions(CARDS_OVERVIEW_COMMANDS, { context: commandContext });

  return (
    <div className="mx-auto flex w-full max-w-[816px] flex-col gap-5 px-6 py-4">
      <CardListDesktop list={list} />
      <ConfirmDialogDesktop copy={ARCHIVE_CARD_DIALOG} {...archiveContext} />
    </div>
  );
}
