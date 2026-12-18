"use client";

import type { CardSummary } from "@/domain/cards/models/card.schema";
import { useCardsOverview } from "@/features/cards-overview/hooks/use-cards-overview";
import { usePaginationQueryParams } from "@/hooks/use-pagination-query-params";
import type { Page } from "@/types/pagination.types";
import type { CardsOverviewDesktopProps } from "../types";

export function useCardsOverviewDesktop(data: Page<CardSummary>): CardsOverviewDesktopProps {
  const { list, commandContext, archiveContext } = useCardsOverview();
  const { paginationContext } = usePaginationQueryParams();

  return { list: { ...list, data, paginationContext }, commandContext, archiveContext };
}
