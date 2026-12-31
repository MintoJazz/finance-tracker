"use client";

import { useMemo } from "react";
import type { CardDetails } from "@/domain/cards/models/card-details.schema";
import { ARCHIVE_CARD_MESSAGES, RESTORE_CARD_MESSAGES } from "@/domain/cards/ui/messages";
import { operationHref } from "@/domain/operations/ui/href";
import { archiveCardAction } from "@/features/archive-card/actions/archive-card.action";
import { restoreCardAction } from "@/features/restore-card/actions/restore-card.action";
import type { CardPanelCommandContext } from "@/features/card-panel/commands/types";
import { useConfirmAction } from "@/hooks/use-confirm-action";
import { useModalHref } from "@/hooks/use-modal-href";
import { useRouteModal } from "@/hooks/use-route-modal";
import { CARDS_HREF, cardHref, cardPanelHref } from "@/lib/routes";

const archive = (card: CardDetails) => archiveCardAction({ id: card.id });
const restore = (card: CardDetails) => restoreCardAction({ id: card.id });

export function useCardPanel(card: CardDetails) {
  const modalHref = useModalHref();
  // Fecha para a lista: o histórico pode ter outro drawer antes deste.
  const drawer = useRouteModal({ closeTo: modalHref(CARDS_HREF) });

  const { context: archiveContext, open: onArchive } = useConfirmAction<CardDetails>({
    action: archive,
    messages: ARCHIVE_CARD_MESSAGES,
  });
  const { context: restoreContext, open: onRestore } = useConfirmAction<CardDetails>({
    action: restore,
    messages: RESTORE_CARD_MESSAGES,
  });

  const commandContext = useMemo<CardPanelCommandContext>(
    () => ({
      item: card,
      pageHref: cardHref(card.id),
      // Compra com o cartão já escolhido
      purchaseHref: operationHref({ nature: "PAY", accountId: card.id, accountKind: "CREDIT" }),
      editHref: modalHref(`${cardPanelHref(card.id)}/edit`),
      adjustLimitHref: modalHref(`${cardPanelHref(card.id)}/adjust-limit`),
      adjustDeadlinesHref: modalHref(`${cardPanelHref(card.id)}/adjust-deadlines`),
      onArchive,
      onRestore,
    }),
    [card, modalHref, onArchive, onRestore],
  );

  return { drawer, commandContext, archiveContext, restoreContext };
}
