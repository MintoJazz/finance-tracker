import type { CardSummary } from "@/domain/cards/models/card.schema";
import type { Action } from "@/types/actions.types";

export interface CardsOverviewCommandContext {
  createHref: string;
  archivedHref: string;
}

export interface CardListCommandContext {
  onView: (card: CardSummary) => void;
  editHref: (card: CardSummary) => string;
  onArchive: (card: CardSummary) => void;
}

export type CardListItemCommandContext = CardListCommandContext & { item: CardSummary };

export type CardsOverviewCommand = Action<CardsOverviewCommandContext>;
export type CardListCommand = Action<CardListItemCommandContext>;
