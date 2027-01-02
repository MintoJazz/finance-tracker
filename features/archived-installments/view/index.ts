import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { useArchivedInstallments } from "@/features/archived-installments/hooks/use-archived-installments";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import ArchivedInstallmentsViewDesktop from "./desktop";
import ArchivedInstallmentsViewMobile from "./mobile";
import type { ArchivedInstallmentsViewProps } from "./types";

export const ArchivedInstallmentsConfig: AdaptiveConfig<InstallmentSummary[], ArchivedInstallmentsViewProps> = {
    views: {
        mobile: { hook: useArchivedInstallments, View: ArchivedInstallmentsViewMobile },
        desktop: { hook: useArchivedInstallments, View: ArchivedInstallmentsViewDesktop },
    },
};
