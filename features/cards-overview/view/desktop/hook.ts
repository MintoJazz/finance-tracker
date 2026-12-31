"use client";

import { useMemo } from "react";
import { useItemPanel } from "@/components/side-drawer";
import type { CardSummary } from "@/domain/cards/models/card.schema";
import { useCardsOverview } from "@/features/cards-overview/hooks/use-cards-overview";
import type { CardsOverviewDesktopProps } from "@/features/cards-overview/view/types";
import { usePaginationQueryParams } from "@/hooks/use-pagination-query-params";
import { CARDS_HREF, cardPanelHref } from "@/lib/routes";
import type { Page } from "@/types/pagination.types";

/** No desktop, ver um cartão abre o painel ao lado da lista, em vez da página. */
export function useCardsOverviewDesktop(data: Page<CardSummary>): CardsOverviewDesktopProps {
  const { list, commandContext, archiveContext } = useCardsOverview();
  const { openPanel, isInPanel } = useItemPanel({ listHref: CARDS_HREF, panelHref: cardPanelHref });
  const { paginationContext } = usePaginationQueryParams({ basePath: CARDS_HREF });

  const context = useMemo(() => ({ ...list.context, onView: openPanel }), [list.context, openPanel]);

  return {
    list: { ...list, context, data, isInPanel, paginationContext },
    commandContext,
    archiveContext,
  };
}
