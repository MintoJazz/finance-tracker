import type { AdjustMonthlyDueDayValues } from "@/features/adjust-installment-deadlines/schemas/adjust-installment-deadlines.schema";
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
