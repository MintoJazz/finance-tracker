import type { AdaptiveConfig } from "@/types/adaptive.types";
import { useAdjustInstallmentDeadlines } from "@/features/adjust-installment-deadlines/hooks/use-adjust-installment-deadlines";
import AdjustInstallmentDeadlinesModalViewDesktop from "./desktop";
import { useAdjustInstallmentDeadlinesDesktop } from "./desktop/hook";
import AdjustInstallmentDeadlinesModalViewMobile from "./mobile";
import type { AdjustInstallmentDeadlinesModalInput, AdjustInstallmentDeadlinesModalProps } from "./types";

export const AdjustInstallmentDeadlinesModalConfig: AdaptiveConfig<
    AdjustInstallmentDeadlinesModalInput,
    AdjustInstallmentDeadlinesModalProps
> = {
    views: {
        mobile: { hook: useAdjustInstallmentDeadlines, View: AdjustInstallmentDeadlinesModalViewMobile },
        desktop: { hook: useAdjustInstallmentDeadlinesDesktop, View: AdjustInstallmentDeadlinesModalViewDesktop },
    },
};
