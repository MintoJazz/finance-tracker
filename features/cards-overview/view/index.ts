import type { CardSummary } from "@/domain/cards/models/card.schema";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import type { Page } from "@/types/pagination.types";
import CardsOverviewViewDesktop from "./desktop";
import { useCardsOverviewDesktop } from "./desktop/hook";
import CardsOverviewViewMobile from "./mobile";
import { useCardsOverviewMobile } from "./mobile/hook";

export const CardsOverviewConfig: AdaptiveConfig<Page<CardSummary>> = {
  views: {
    mobile: { hook: useCardsOverviewMobile, View: CardsOverviewViewMobile },
    desktop: { hook: useCardsOverviewDesktop, View: CardsOverviewViewDesktop },
  },
};
