import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import type { AdjustMonthlyDueDayValues } from "@/features/adjust-installment-deadlines/schemas/adjust-installment-deadlines.schema";

export interface DeadlinesWizardMobileProps {
    isOpen: boolean;
    installment: InstallmentSummary;
    onSubmit: (values: AdjustMonthlyDueDayValues) => Promise<void>;
    onClose: () => void;
    onOpenChangeComplete: (open: boolean) => void;
}
