import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import type { ChangeInstallmentCategoryValues } from "@/features/change-installment-category/schemas/change-installment-category.schema";

export interface CategoryWizardProps {
    isOpen: boolean;
    installment: InstallmentSummary;
    options: CategoryOptions;
    onSubmit: (values: ChangeInstallmentCategoryValues) => Promise<void>;
    onClose: () => void;
    onOpenChangeComplete: (open: boolean) => void;
}
