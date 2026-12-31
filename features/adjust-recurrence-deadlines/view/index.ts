import { useAdjustRecurrenceDeadlinesModal } from "@/features/adjust-recurrence-deadlines/hooks/use-adjust-recurrence-deadlines";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import AdjustRecurrenceDeadlinesModalViewDesktop from "./desktop";
import { useAdjustRecurrenceDeadlinesModalDesktop } from "./desktop/hook";
import AdjustRecurrenceDeadlinesModalViewMobile from "./mobile";
import type { AdjustRecurrenceDeadlinesModalInput, AdjustRecurrenceDeadlinesModalProps } from "./types";

export const AdjustRecurrenceDeadlinesModalConfig: AdaptiveConfig<AdjustRecurrenceDeadlinesModalInput, AdjustRecurrenceDeadlinesModalProps> = {
    views: {
        mobile: { hook: useAdjustRecurrenceDeadlinesModal, View: AdjustRecurrenceDeadlinesModalViewMobile },
        desktop: { hook: useAdjustRecurrenceDeadlinesModalDesktop, View: AdjustRecurrenceDeadlinesModalViewDesktop },
    },
};
