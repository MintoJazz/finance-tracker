import type { AdjustMonthlyDueDayValues } from "@/modules/installments/models/schemas/installment-deadlines.schema";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";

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
