import type {
  CardListDesktopSlice,
  CardListMobileSlice,
} from "@/features/cards-overview/blocks/card-list/types";
import type { CardsOverviewBase } from "@/features/cards-overview/hooks/use-cards-overview";

type OverviewSlices = Omit<CardsOverviewBase, "list">;

export interface CardsOverviewDesktopProps extends OverviewSlices {
  list: CardListDesktopSlice;
}

export interface CardsOverviewMobileProps extends OverviewSlices {
  list: CardListMobileSlice;
}
