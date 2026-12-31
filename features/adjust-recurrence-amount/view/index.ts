import { useAdjustRecurrenceAmountModal } from "@/features/adjust-recurrence-amount/hooks/use-adjust-recurrence-amount";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import AdjustRecurrenceAmountModalViewDesktop from "./desktop";
import { useAdjustRecurrenceAmountModalDesktop } from "./desktop/hook";
import AdjustRecurrenceAmountModalViewMobile from "./mobile";
import type { AdjustRecurrenceAmountModalInput, AdjustRecurrenceAmountModalProps } from "./types";

export const AdjustRecurrenceAmountModalConfig: AdaptiveConfig<AdjustRecurrenceAmountModalInput, AdjustRecurrenceAmountModalProps> = {
    views: {
        mobile: { hook: useAdjustRecurrenceAmountModal, View: AdjustRecurrenceAmountModalViewMobile },
        desktop: { hook: useAdjustRecurrenceAmountModalDesktop, View: AdjustRecurrenceAmountModalViewDesktop },
    },
};
