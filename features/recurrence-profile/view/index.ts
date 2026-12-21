import { useRecurrenceProfile } from "@/features/recurrence-profile/hooks/use-recurrence-profile";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import RecurrenceProfileViewDesktop from "./desktop";
import RecurrenceProfileViewMobile from "./mobile";
import type { RecurrenceProfileInput, RecurrenceProfileProps } from "./types";

/** Desktop e mobile usam o mesmo hook: não há diferença de dados entre eles. */
export const RecurrenceProfileConfig: AdaptiveConfig<RecurrenceProfileInput, RecurrenceProfileProps> = {
    views: {
        mobile: { hook: useRecurrenceProfile, View: RecurrenceProfileViewMobile },
        desktop: { hook: useRecurrenceProfile, View: RecurrenceProfileViewDesktop },
    },
};
