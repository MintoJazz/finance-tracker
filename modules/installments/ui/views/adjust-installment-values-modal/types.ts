import type { InstallmentSummary } from "@/modules/installments/models/schemas/installment-item.schema";
import type { AdjustInstallmentValuesValues } from "@/modules/installments/models/schemas/installment-values.schema";

export interface AdjustInstallmentValuesModalInput {
    installment: InstallmentSummary;
}

export interface AdjustInstallmentValuesModalProps {
    isOpen: boolean;
    installment: InstallmentSummary;
    onSubmit: (values: AdjustInstallmentValuesValues) => Promise<void>;
    onClose: () => void;
    onOpenChangeComplete: (open: boolean) => void;
}
