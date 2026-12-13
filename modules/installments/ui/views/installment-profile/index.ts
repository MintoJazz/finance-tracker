import type { AdaptiveConfig } from "@/types/adaptive.types";
import InstallmentProfileViewDesktop from "./desktop";
import { useInstallmentProfile } from "./hook";
import InstallmentProfileViewMobile from "./mobile";
import type { InstallmentProfileInput, InstallmentProfileProps } from "./types";

export const InstallmentProfileConfig: AdaptiveConfig<InstallmentProfileInput, InstallmentProfileProps> = {
    views: {
        mobile: { hook: useInstallmentProfile, View: InstallmentProfileViewMobile },
        desktop: { hook: useInstallmentProfile, View: InstallmentProfileViewDesktop },
    },
};

export * from "./types";
