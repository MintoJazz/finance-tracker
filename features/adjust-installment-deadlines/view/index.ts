import type { AdaptiveConfig } from "@/types/adaptive.types";
import { useAdjustInstallmentDeadlines } from "@/features/adjust-installment-deadlines/hooks/use-adjust-installment-deadlines";
import AdjustInstallmentDeadlinesModalViewDesktop from "./desktop";
import AdjustInstallmentDeadlinesModalViewMobile from "./mobile";
import type { AdjustInstallmentDeadlinesModalInput, AdjustInstallmentDeadlinesModalProps } from "./types";

/** Desktop e mobile usam o mesmo hook: não há diferença de dados entre eles. */
export const AdjustInstallmentDeadlinesModalConfig: AdaptiveConfig<
    AdjustInstallmentDeadlinesModalInput,
    AdjustInstallmentDeadlinesModalProps
> = {
    views: {
        mobile: { hook: useAdjustInstallmentDeadlines, View: AdjustInstallmentDeadlinesModalViewMobile },
        desktop: { hook: useAdjustInstallmentDeadlines, View: AdjustInstallmentDeadlinesModalViewDesktop },
    },
};
