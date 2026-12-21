import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import RecurrencesOverviewViewDesktop from "@/features/recurrences-overview/view/desktop";
import { useRecurrenceOverview } from "@/features/recurrences-overview/view/desktop/hook";
import RecurrencesOverviewViewMobile from "@/features/recurrences-overview/view/mobile";
import { useMobileRecurrenceOverview } from "@/features/recurrences-overview/view/mobile/hook";

export const RecurrencesOverviewConfig: AdaptiveConfig<RecurrenceSummary[]> = {
    views: {
        mobile: {
            hook: useMobileRecurrenceOverview,
            View: RecurrencesOverviewViewMobile,
        },
        desktop: {
            hook: useRecurrenceOverview,
            View: RecurrencesOverviewViewDesktop,
        },
    },
};

