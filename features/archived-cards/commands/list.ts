import { ArchiveRestore } from "lucide-react";
import type { CardSummary } from "@/domain/cards/models/card.schema";
import type { Action } from "@/types/actions.types";

export interface ArchivedCardListContext {
  onRestore: (card: CardSummary) => void;
}

type ArchivedCardCommandContext = ArchivedCardListContext & { item: CardSummary };

export const ARCHIVED_CARD_COMMANDS: Action<ArchivedCardCommandContext>[] = [
  {
    id: "restore",
    label: "Desarquivar",
    icon: ArchiveRestore,
    onClick: (ctx) => ctx.onRestore(ctx.item),
  },
];
