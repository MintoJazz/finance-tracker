import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import type { AdjustInstallmentValuesValues } from "@/features/adjust-installment-values/schemas/adjust-installment-values.schema";

export interface ValuesWizardMobileProps {
    isOpen: boolean;
    installment: InstallmentSummary;
    onSubmit: (values: AdjustInstallmentValuesValues) => Promise<void>;
    onClose: () => void;
    onOpenChangeComplete: (open: boolean) => void;
}
