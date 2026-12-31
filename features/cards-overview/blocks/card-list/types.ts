import type { CardSummary } from "@/domain/cards/models/card.schema";
import type { CardListCommandContext } from "@/features/cards-overview/commands/types";
import type { Page } from "@/types/pagination.types";

/** O que a lista recebe nos dois viewports: busca e comandos do item. */
export interface CardListBaseSlice {
  searchProps: { value: string; onValueChange: (value: string) => void };
  context: CardListCommandContext;
}

export interface CardListDesktopSlice extends CardListBaseSlice {
  data: Page<CardSummary>;
  /** Cartão com o painel aberto ao lado. */
  isInPanel: (card: CardSummary) => boolean;
  paginationContext: {
    setPage: (val: number) => void;
    setPageSize: (val: number) => void;
  };
}

export interface CardListMobileSlice extends CardListBaseSlice {
  items: CardSummary[];
  unfilteredTotal: number;
  hasMore: boolean;
  isLoadingMore: boolean;
  sentinelRef: (node: HTMLDivElement | null) => void;
}
