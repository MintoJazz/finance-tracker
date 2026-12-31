import type { AdaptiveConfig } from "@/types/adaptive.types";
import { useAdjustInstallmentValues } from "@/features/adjust-installment-values/hooks/use-adjust-installment-values";
import AdjustInstallmentValuesModalViewDesktop from "./desktop";
import { useAdjustInstallmentValuesDesktop } from "./desktop/hook";
import AdjustInstallmentValuesModalViewMobile from "./mobile";
import type { AdjustInstallmentValuesModalInput, AdjustInstallmentValuesModalProps } from "./types";

export const AdjustInstallmentValuesModalConfig: AdaptiveConfig<
    AdjustInstallmentValuesModalInput,
    AdjustInstallmentValuesModalProps
> = {
    views: {
        mobile: { hook: useAdjustInstallmentValues, View: AdjustInstallmentValuesModalViewMobile },
        desktop: { hook: useAdjustInstallmentValuesDesktop, View: AdjustInstallmentValuesModalViewDesktop },
    },
};
