import type { AdaptiveConfig } from "@/types/adaptive.types";
import AdjustInstallmentValuesModalViewDesktop from "@/features/adjust-installment-values/view/desktop";
import { useAdjustInstallmentValuesModal } from "@/features/adjust-installment-values/hooks/use-adjust-installment-values";
import AdjustInstallmentValuesModalViewMobile from "@/features/adjust-installment-values/view/mobile";
import type {
    AdjustInstallmentValuesModalInput,
    AdjustInstallmentValuesModalProps,
} from "./types";

export const AdjustInstallmentValuesModalConfig: AdaptiveConfig<
    AdjustInstallmentValuesModalInput,
    AdjustInstallmentValuesModalProps
> = {
    views: {
        mobile: {
            hook: useAdjustInstallmentValuesModal,
            View: AdjustInstallmentValuesModalViewMobile,
        },
        desktop: {
            hook: useAdjustInstallmentValuesModal,
            View: AdjustInstallmentValuesModalViewDesktop,
        },
    },
};

export { useAdjustInstallmentValuesModal } from "@/features/adjust-installment-values/hooks/use-adjust-installment-values";
export * from "./types";
