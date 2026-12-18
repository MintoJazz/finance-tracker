import type { CardSummary } from "@/domain/cards/models/card.schema";
import type { ArchivedCardListContext } from "@/features/archived-cards/commands/list";
import type { ConfirmDialogContext } from "@/hooks/use-confirm-action";

export interface ArchivedCardsViewProps {
  list: {
    items: CardSummary[];
    context: ArchivedCardListContext;
  };
  restoreContext: ConfirmDialogContext;
}
