import type { InstallmentCyclesResult } from "@/modules/installments/models/schemas/installment-cycles.schema";
import type { InstallmentSummary } from "@/modules/installments/models/schemas/installment-item.schema";
import type { InstallmentActionContext } from "../../menu-actions";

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
