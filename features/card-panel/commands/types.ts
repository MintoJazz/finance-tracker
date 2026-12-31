import type { CardDetails } from "@/domain/cards/models/card-details.schema";
import type { Action } from "@/types/actions.types";

export interface CardPanelCommandContext {
  item: CardDetails;
  pageHref: string;
  purchaseHref: string;
  editHref: string;
  adjustLimitHref: string;
  adjustDeadlinesHref: string;
  onArchive: (card: CardDetails) => void;
  onRestore: (card: CardDetails) => void;
}

export type CardPanelCommand = Action<CardPanelCommandContext>;
