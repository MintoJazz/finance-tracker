import type { AdaptiveConfig } from "@/types/adaptive.types";
import { useAdjustInstallmentValues } from "@/features/adjust-installment-values/hooks/use-adjust-installment-values";
import AdjustInstallmentValuesModalViewDesktop from "./desktop";
import AdjustInstallmentValuesModalViewMobile from "./mobile";
import type { AdjustInstallmentValuesModalInput, AdjustInstallmentValuesModalProps } from "./types";

/** Desktop e mobile usam o mesmo hook: não há diferença de dados entre eles. */
export const AdjustInstallmentValuesModalConfig: AdaptiveConfig<
    AdjustInstallmentValuesModalInput,
    AdjustInstallmentValuesModalProps
> = {
    views: {
        mobile: { hook: useAdjustInstallmentValues, View: AdjustInstallmentValuesModalViewMobile },
        desktop: { hook: useAdjustInstallmentValues, View: AdjustInstallmentValuesModalViewDesktop },
    },
};
