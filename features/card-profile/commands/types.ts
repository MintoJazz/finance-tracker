import type { CardDetails } from "@/domain/cards/models/card-details.schema";
import type { Action } from "@/types/actions.types";

export interface CardProfileCommandContext {
  item: CardDetails;
  editHref: (card: CardDetails) => string;
  adjustLimitHref: (card: CardDetails) => string;
  adjustDeadlinesHref: (card: CardDetails) => string;
  onArchive: (card: CardDetails) => void;
  onRestore: (card: CardDetails) => void;
}

export type CardProfileCommand = Action<CardProfileCommandContext>;
