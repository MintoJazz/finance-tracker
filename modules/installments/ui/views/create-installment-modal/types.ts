import type { InstallmentFormValues } from "@/features/create-installment/schemas/create-installment.schema";
import type { InstallmentFormOptions } from "@/features/create-installment/schemas/form-options.schema";

export interface CreateInstallmentModalInput {
    options: InstallmentFormOptions;
    defaultValues?: Partial<InstallmentFormValues>;
}

export interface CreateInstallmentModalProps {
    isOpen: boolean;
    options: InstallmentFormOptions;
    initialData: InstallmentFormValues;
    onSubmit: (data: InstallmentFormValues) => Promise<void>;
    onClose: () => void;
    onOpenChangeComplete?: (open: boolean) => void;
}
