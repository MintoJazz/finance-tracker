import { useInstallmentProfile } from "@/features/installment-profile/hooks/use-installment-profile";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import InstallmentProfileViewDesktop from "./desktop";
import InstallmentProfileViewMobile from "./mobile";
import type { InstallmentProfileInput, InstallmentProfileProps } from "./types";

/** Desktop e mobile usam o mesmo hook: não há diferença de dados entre eles. */
export const InstallmentProfileConfig: AdaptiveConfig<InstallmentProfileInput, InstallmentProfileProps> = {
    views: {
        mobile: { hook: useInstallmentProfile, View: InstallmentProfileViewMobile },
        desktop: { hook: useInstallmentProfile, View: InstallmentProfileViewDesktop },
    },
};
