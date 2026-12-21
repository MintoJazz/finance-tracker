import type { UpdateInstallmentNameValues } from "@/modules/installments/models/schemas/installment-edit.schema";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";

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
