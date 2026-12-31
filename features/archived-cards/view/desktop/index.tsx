"use client";

import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { RESTORE_CARD_DIALOG } from "@/domain/cards/ui/messages";
import { ArchivedCardList } from "@/features/archived-cards/components/archived-card-list";
import { EmptyArchivedCards } from "@/features/archived-cards/components/empty-archived-cards";
import type { ArchivedCardsViewProps } from "../types";

export default function ArchivedCardsViewDesktop({ list, restoreContext }: ArchivedCardsViewProps) {
  return (
    <>
      {list.items.length > 0 ? <ArchivedCardList {...list} /> : <EmptyArchivedCards />}
      <ConfirmDialogDesktop copy={RESTORE_CARD_DIALOG} {...restoreContext} />
    </>
  );
}
