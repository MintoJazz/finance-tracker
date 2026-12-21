import type { AdaptiveConfig } from "@/types/adaptive.types";
import ChangeInstallmentCardModalViewDesktop from "@/features/change-installment-card/view/desktop";
import { useChangeInstallmentCardModal } from "@/features/change-installment-card/hooks/use-change-installment-card";
import ChangeInstallmentCardModalViewMobile from "@/features/change-installment-card/view/mobile";
import type {
    ChangeInstallmentCardModalInput,
    ChangeInstallmentCardModalProps,
} from "./types";

export const ChangeInstallmentCardModalConfig: AdaptiveConfig<
    ChangeInstallmentCardModalInput,
    ChangeInstallmentCardModalProps
> = {
    views: {
        mobile: {
            hook: useChangeInstallmentCardModal,
            View: ChangeInstallmentCardModalViewMobile,
        },
        desktop: {
            hook: useChangeInstallmentCardModal,
            View: ChangeInstallmentCardModalViewDesktop,
        },
    },
};

export { useChangeInstallmentCardModal } from "@/features/change-installment-card/hooks/use-change-installment-card";
export * from "./types";
