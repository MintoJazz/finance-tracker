import type { ChangeInstallmentCategoryValues } from "@/modules/installments/models/schemas/installment-category.schema";
import type { InstallmentFormOptions } from "@/modules/installments/models/schemas/installment-form-options.schema";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";

export interface ChangeInstallmentCategoryModalInput {
    installment: InstallmentSummary;
    options: InstallmentFormOptions;
}

export interface ChangeInstallmentCategoryModalProps {
    isOpen: boolean;
    installment: InstallmentSummary;
    options: InstallmentFormOptions;
    onSubmit: (values: ChangeInstallmentCategoryValues) => Promise<void>;
    onClose: () => void;
    onOpenChangeComplete: (open: boolean) => void;
}
