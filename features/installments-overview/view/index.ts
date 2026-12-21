import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import InstallmentsOverviewViewDesktop from "@/features/installments-overview/view/desktop";
import { useInstallmentOverview } from "@/features/installments-overview/view/desktop/hook";
import InstallmentsOverviewViewMobile from "@/features/installments-overview/view/mobile";
import { useMobileInstallmentOverview } from "@/features/installments-overview/view/mobile/hook";

export const InstallmentsOverviewConfig: AdaptiveConfig<InstallmentSummary[]> = {
    views: {
        mobile: {
            hook: useMobileInstallmentOverview,
            View: InstallmentsOverviewViewMobile,
        },
        desktop: {
            hook: useInstallmentOverview,
            View: InstallmentsOverviewViewDesktop,
        },
    },
};
