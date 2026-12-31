import type { AdaptiveConfig } from "@/types/adaptive.types";
import { useChangeInstallmentCard } from "@/features/change-installment-card/hooks/use-change-installment-card";
import ChangeInstallmentCardModalViewDesktop from "./desktop";
import { useChangeInstallmentCardDesktop } from "./desktop/hook";
import ChangeInstallmentCardModalViewMobile from "./mobile";
import type { ChangeInstallmentCardModalInput, ChangeInstallmentCardModalProps } from "./types";

export const ChangeInstallmentCardModalConfig: AdaptiveConfig<ChangeInstallmentCardModalInput, ChangeInstallmentCardModalProps> = {
    views: {
        mobile: { hook: useChangeInstallmentCard, View: ChangeInstallmentCardModalViewMobile },
        desktop: { hook: useChangeInstallmentCardDesktop, View: ChangeInstallmentCardModalViewDesktop },
    },
};
