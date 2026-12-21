import { useAdjustRecurrenceDeadlinesModal } from "@/features/adjust-recurrence-deadlines/hooks/use-adjust-recurrence-deadlines";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import AdjustRecurrenceDeadlinesModalViewDesktop from "./desktop";
import AdjustRecurrenceDeadlinesModalViewMobile from "./mobile";
import type { AdjustRecurrenceDeadlinesModalInput, AdjustRecurrenceDeadlinesModalProps } from "./types";

export const AdjustRecurrenceDeadlinesModalConfig: AdaptiveConfig<AdjustRecurrenceDeadlinesModalInput, AdjustRecurrenceDeadlinesModalProps> = {
    views: {
        mobile: { hook: useAdjustRecurrenceDeadlinesModal, View: AdjustRecurrenceDeadlinesModalViewMobile },
        desktop: { hook: useAdjustRecurrenceDeadlinesModal, View: AdjustRecurrenceDeadlinesModalViewDesktop },
    },
};
