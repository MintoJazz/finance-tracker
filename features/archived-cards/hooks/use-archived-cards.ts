"use client";

import type { CardSummary } from "@/domain/cards/models/card.schema";
import { RESTORE_CARD_MESSAGES } from "@/domain/cards/ui/messages";
import type { ArchivedCardsViewProps } from "@/features/archived-cards/view/types";
import { restoreCardAction } from "@/features/restore-card/actions/restore-card.action";
import { useMemo } from "react";
import { useConfirmAction } from "@/hooks/use-confirm-action";

const restore = (card: CardSummary) => restoreCardAction({ id: card.id });

/** Desktop e mobile só diferem no diálogo: os dois usam este hook. */
export function useArchivedCards(items: CardSummary[]): ArchivedCardsViewProps {
  const { context: restoreContext, open: onRestore } = useConfirmAction<CardSummary>({
    action: restore,
    messages: RESTORE_CARD_MESSAGES,
  });

  const context = useMemo(() => ({ onRestore }), [onRestore]);

  return { list: { items, context }, restoreContext };
}
