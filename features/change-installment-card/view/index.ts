import type { AdaptiveConfig } from "@/types/adaptive.types";
import { useChangeInstallmentCard } from "@/features/change-installment-card/hooks/use-change-installment-card";
import ChangeInstallmentCardModalViewDesktop from "./desktop";
import ChangeInstallmentCardModalViewMobile from "./mobile";
import type { ChangeInstallmentCardModalInput, ChangeInstallmentCardModalProps } from "./types";

/** Desktop e mobile usam o mesmo hook: não há diferença de dados entre eles. */
export const ChangeInstallmentCardModalConfig: AdaptiveConfig<ChangeInstallmentCardModalInput, ChangeInstallmentCardModalProps> = {
    views: {
        mobile: { hook: useChangeInstallmentCard, View: ChangeInstallmentCardModalViewMobile },
        desktop: { hook: useChangeInstallmentCard, View: ChangeInstallmentCardModalViewDesktop },
    },
};
