import type { InstallmentCyclesResult } from "@/features/installment-profile/schemas/search-params.schema";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import type { InstallmentActionContext } from "@/modules/installments/ui/menu-actions";

export interface InstallmentProfileInput {
    installment: InstallmentSummary;
    cycles: InstallmentCyclesResult | null;
    cyclesError: string | null;
}

export interface InstallmentProfileProps extends InstallmentProfileInput {
    actionContext: InstallmentActionContext;
    isLoadingCycles: boolean;
    onNavigateOffset: (offset: number) => void;
    isVisible: boolean;
    onToggleVisibility: () => void;
}
