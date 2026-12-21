import type { AdaptiveConfig } from "@/types/adaptive.types";
import type {
    AdjustRecurrenceAmountModalInput,
    AdjustRecurrenceAmountModalProps,
} from "@/features/adjust-recurrence-amount/view/types";
import { useAdjustRecurrenceAmountModal } from "@/features/adjust-recurrence-amount/hooks/use-adjust-recurrence-amount";
import AdjustRecurrenceAmountModalViewDesktop from "@/features/adjust-recurrence-amount/view/desktop";
import AdjustRecurrenceAmountModalViewMobile from "@/features/adjust-recurrence-amount/view/mobile";

export const AdjustRecurrenceAmountModalConfig: AdaptiveConfig<
    AdjustRecurrenceAmountModalInput,
    AdjustRecurrenceAmountModalProps
> = {
    views: {
        mobile: {
            hook: useAdjustRecurrenceAmountModal,
            View: AdjustRecurrenceAmountModalViewMobile,
        },
        desktop: {
            hook: useAdjustRecurrenceAmountModal,
            View: AdjustRecurrenceAmountModalViewDesktop,
        },
    },
};

export { useAdjustRecurrenceAmountModal } from "@/features/adjust-recurrence-amount/hooks/use-adjust-recurrence-amount";
export * from "@/features/adjust-recurrence-amount/view/types";
