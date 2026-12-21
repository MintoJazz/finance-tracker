import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import type { Page } from "@/types/pagination.types";
import RecurrencesOverviewViewDesktop from "./desktop";
import { useRecurrencesOverviewDesktop } from "./desktop/hook";
import RecurrencesOverviewViewMobile from "./mobile";
import { useRecurrencesOverviewMobile } from "./mobile/hook";

export const RecurrencesOverviewConfig: AdaptiveConfig<Page<RecurrenceSummary>> = {
    views: {
        mobile: { hook: useRecurrencesOverviewMobile, View: RecurrencesOverviewViewMobile },
        desktop: { hook: useRecurrencesOverviewDesktop, View: RecurrencesOverviewViewDesktop },
    },
};
