import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import type { Page } from "@/types/pagination.types";
import InstallmentsOverviewViewDesktop from "./desktop";
import { useInstallmentsOverviewDesktop } from "./desktop/hook";
import InstallmentsOverviewViewMobile from "./mobile";
import { useInstallmentsOverviewMobile } from "./mobile/hook";

export const InstallmentsOverviewConfig: AdaptiveConfig<Page<InstallmentSummary>> = {
    views: {
        mobile: { hook: useInstallmentsOverviewMobile, View: InstallmentsOverviewViewMobile },
        desktop: { hook: useInstallmentsOverviewDesktop, View: InstallmentsOverviewViewDesktop },
    },
};
