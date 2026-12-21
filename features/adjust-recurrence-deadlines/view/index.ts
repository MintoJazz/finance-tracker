import type { AdaptiveConfig } from "@/types/adaptive.types";
import type {
    AdjustRecurrenceDeadlinesModalInput,
    AdjustRecurrenceDeadlinesModalProps,
} from "@/features/adjust-recurrence-deadlines/view/types";
import { useAdjustRecurrenceDeadlinesModal } from "@/features/adjust-recurrence-deadlines/hooks/use-adjust-recurrence-deadlines";
import AdjustRecurrenceDeadlinesModalViewDesktop from "@/features/adjust-recurrence-deadlines/view/desktop";
import AdjustRecurrenceDeadlinesModalViewMobile from "@/features/adjust-recurrence-deadlines/view/mobile";

export const AdjustRecurrenceDeadlinesModalConfig: AdaptiveConfig<
    AdjustRecurrenceDeadlinesModalInput,
    AdjustRecurrenceDeadlinesModalProps
> = {
    views: {
        mobile: {
            hook: useAdjustRecurrenceDeadlinesModal,
            View: AdjustRecurrenceDeadlinesModalViewMobile,
        },
        desktop: {
            hook: useAdjustRecurrenceDeadlinesModal,
            View: AdjustRecurrenceDeadlinesModalViewDesktop,
        },
    },
};

export { useAdjustRecurrenceDeadlinesModal } from "@/features/adjust-recurrence-deadlines/hooks/use-adjust-recurrence-deadlines";
export * from "@/features/adjust-recurrence-deadlines/view/types";
