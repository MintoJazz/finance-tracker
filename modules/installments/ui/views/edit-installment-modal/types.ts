import type { UpdateInstallmentNameValues } from "@/features/update-installment/schemas/update-installment-name.schema";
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
