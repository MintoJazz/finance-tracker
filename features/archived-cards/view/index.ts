import type { CardSummary } from "@/domain/cards/models/card.schema";
import { useArchivedCards } from "@/features/archived-cards/hooks/use-archived-cards";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import ArchivedCardsViewDesktop from "./desktop";
import ArchivedCardsViewMobile from "./mobile";
import type { ArchivedCardsViewProps } from "./types";

export const ArchivedCardsConfig: AdaptiveConfig<CardSummary[], ArchivedCardsViewProps> = {
  views: {
    mobile: { hook: useArchivedCards, View: ArchivedCardsViewMobile },
    desktop: { hook: useArchivedCards, View: ArchivedCardsViewDesktop },
  },
};
