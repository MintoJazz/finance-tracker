"use client";

import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { Card } from "@/components/ui/card";
import { CardMobileList } from "@/domain/cards/ui/blocks/card-mobile-list";
import { RESTORE_CARD_DIALOG } from "@/domain/cards/ui/messages";
import { ARCHIVED_CARD_COMMANDS } from "@/features/archived-cards/commands/list";
import { EmptyArchivedCards } from "@/features/archived-cards/components/empty-archived-cards";
import type { ArchivedCardsViewProps } from "../types";

export default function ArchivedCardsViewDesktop({ list, restoreContext }: ArchivedCardsViewProps) {
  return (
    <>
      <CardMobileList
        {...list}
        actions={ARCHIVED_CARD_COMMANDS}
        empty={<EmptyArchivedCards />}
        wrap={(rows) => <Card className="overflow-hidden p-0">{rows}</Card>}
      />
      <ConfirmDialogDesktop copy={RESTORE_CARD_DIALOG} {...restoreContext} />
    </>
  );
}
