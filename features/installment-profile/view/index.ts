import type { AdaptiveConfig } from "@/types/adaptive.types";
import InstallmentProfileViewDesktop from "@/features/installment-profile/view/desktop";
import { useInstallmentProfile } from "@/features/installment-profile/hooks/use-installment-profile";
import InstallmentProfileViewMobile from "@/features/installment-profile/view/mobile";
import type { InstallmentProfileInput, InstallmentProfileProps } from "./types";

export const InstallmentProfileConfig: AdaptiveConfig<InstallmentProfileInput, InstallmentProfileProps> = {
    views: {
        mobile: { hook: useInstallmentProfile, View: InstallmentProfileViewMobile },
        desktop: { hook: useInstallmentProfile, View: InstallmentProfileViewDesktop },
    },
};

export * from "./types";
