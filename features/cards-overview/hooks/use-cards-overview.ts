"use client";

import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { ARCHIVE_CARD_MESSAGES } from "@/domain/cards/ui/messages";
import type { CardSummary } from "@/domain/cards/models/card.schema";
import { archiveCardAction } from "@/features/archive-card/actions/archive-card.action";
import type { CardListBaseSlice } from "@/features/cards-overview/blocks/card-list/types";
import type {
  CardListCommandContext,
  CardsOverviewCommandContext,
} from "@/features/cards-overview/commands/types";
import { useConfirmAction } from "@/hooks/use-confirm-action";
import { useModalHref } from "@/hooks/use-modal-href";
import { useOverviewFilters } from "@/hooks/use-overview-filters";
import { CARDS_HREF, cardHref } from "@/lib/routes";
import { useUnsavedGuard } from "@/components/side-drawer";

const archive = (card: CardSummary) => archiveCardAction({ id: card.id });

/** O que desktop e mobile têm em comum: busca, comandos e confirmação de arquivar. */
export function useCardsOverview() {
  const router = useRouter();
  const modalHref = useModalHref();
  const guard = useUnsavedGuard();
  const { debouncedSearch, filterContext } = useOverviewFilters({ basePath: CARDS_HREF, guard });

  const { context: archiveContext, open: onArchive } = useConfirmAction<CardSummary>({
    action: archive,
    messages: ARCHIVE_CARD_MESSAGES,
  });

  const overviewCommandContext = useMemo<CardsOverviewCommandContext>(
    () => ({ createHref: modalHref(`${CARDS_HREF}/create`), archivedHref: modalHref(`${CARDS_HREF}/archived`) }),
    [modalHref],
  );

  const listCommandContext = useMemo<CardListCommandContext>(
    () => ({
      onView: (card) => router.push(cardHref(card.id)),
      editHref: (card) => modalHref(`${cardHref(card.id)}/edit`),
      onArchive,
    }),
    [router, modalHref, onArchive],
  );

  const list: CardListBaseSlice = {
    searchProps: filterContext.searchProps,
    context: listCommandContext,
  };

  return { debouncedSearch, list, commandContext: overviewCommandContext, archiveContext };
}

export type CardsOverviewBase = Omit<ReturnType<typeof useCardsOverview>, "debouncedSearch">;
