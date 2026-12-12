import type { AdjustMonthlyDueDayValues } from "@/modules/installments/models/schemas/installment-deadlines.schema";
import type { InstallmentSummary } from "@/modules/installments/models/schemas/installment-item.schema";

export interface AdjustInstallmentDeadlinesModalInput {
    installment: InstallmentSummary;
}

export interface AdjustInstallmentDeadlinesModalProps {
    isOpen: boolean;
    installment: InstallmentSummary;
    onSubmit: (values: AdjustMonthlyDueDayValues) => Promise<void>;
    onClose: () => void;
    onOpenChangeComplete: (open: boolean) => void;
}
