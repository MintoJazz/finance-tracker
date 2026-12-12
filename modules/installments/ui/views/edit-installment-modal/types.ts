import type { UpdateInstallmentNameValues } from "@/modules/installments/models/schemas/installment-edit.schema";
import type { InstallmentSummary } from "@/modules/installments/models/schemas/installment-item.schema";

export interface EditInstallmentModalInput {
    installment: InstallmentSummary;
}

export interface EditInstallmentModalProps {
    isOpen: boolean;
    installment: InstallmentSummary;
    onSubmit: (values: UpdateInstallmentNameValues) => Promise<void>;
    onClose: () => void;
    onOpenChangeComplete: (open: boolean) => void;
}
