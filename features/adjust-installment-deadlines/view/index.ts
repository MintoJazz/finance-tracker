import type { AdaptiveConfig } from "@/types/adaptive.types";
import AdjustInstallmentDeadlinesModalViewDesktop from "@/features/adjust-installment-deadlines/view/desktop";
import { useAdjustInstallmentDeadlinesModal } from "@/features/adjust-installment-deadlines/hooks/use-adjust-installment-deadlines";
import AdjustInstallmentDeadlinesModalViewMobile from "@/features/adjust-installment-deadlines/view/mobile";
import type {
    AdjustInstallmentDeadlinesModalInput,
    AdjustInstallmentDeadlinesModalProps,
} from "./types";

export const AdjustInstallmentDeadlinesModalConfig: AdaptiveConfig<
    AdjustInstallmentDeadlinesModalInput,
    AdjustInstallmentDeadlinesModalProps
> = {
    views: {
        mobile: {
            hook: useAdjustInstallmentDeadlinesModal,
            View: AdjustInstallmentDeadlinesModalViewMobile,
        },
        desktop: {
            hook: useAdjustInstallmentDeadlinesModal,
            View: AdjustInstallmentDeadlinesModalViewDesktop,
        },
    },
};

export { useAdjustInstallmentDeadlinesModal } from "@/features/adjust-installment-deadlines/hooks/use-adjust-installment-deadlines";
export * from "./types";
