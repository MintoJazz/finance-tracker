import type { AdaptiveConfig } from "@/types/adaptive.types";
import type { RecurrenceProfileInput } from "@/features/recurrence-profile/view/types";
import RecurrenceProfileViewDesktop from "@/features/recurrence-profile/view/desktop";
import { useRecurrenceProfileDesktop } from "@/features/recurrence-profile/view/desktop/hook";
import RecurrenceProfileViewMobile from "@/features/recurrence-profile/view/mobile";
import { useRecurrenceProfileMobile } from "@/features/recurrence-profile/view/mobile/hook";

export const RecurrenceProfileAdaptiveConfig: AdaptiveConfig<RecurrenceProfileInput> = {
    views: {
        mobile: {
            hook: useRecurrenceProfileMobile,
            View: RecurrenceProfileViewMobile,
        },
        desktop: {
            hook: useRecurrenceProfileDesktop,
            View: RecurrenceProfileViewDesktop,
        },
    },
};

export * from "@/features/recurrence-profile/view/types";
export { default as RecurrenceProfileViewDesktop } from "@/features/recurrence-profile/view/desktop";
export { default as RecurrenceProfileViewMobile } from "@/features/recurrence-profile/view/mobile";
