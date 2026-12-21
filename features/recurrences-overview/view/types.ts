import type {
    RecurrenceListDesktopSlice,
    RecurrenceListMobileSlice,
} from "@/features/recurrences-overview/blocks/recurrence-list/types";
import type { RecurrencesOverviewBase } from "@/features/recurrences-overview/hooks/use-recurrences-overview";

type OverviewSlices = Omit<RecurrencesOverviewBase, "list">;

export interface RecurrencesOverviewDesktopProps extends OverviewSlices {
    list: RecurrenceListDesktopSlice;
}

export interface RecurrencesOverviewMobileProps extends OverviewSlices {
    list: RecurrenceListMobileSlice;
}
