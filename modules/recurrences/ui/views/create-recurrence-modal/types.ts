import type { RecurrenceFormValues } from "@/modules/recurrences/models/schemas/recurrence-form.schema";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";

export interface CreateRecurrenceModalInput {
    options: CategoryOptions;
    defaultValues?: Partial<RecurrenceFormValues>;
}

export interface CreateRecurrenceModalProps {
    isOpen: boolean;
    options: CategoryOptions;
    initialData: RecurrenceFormValues;
    onSubmit: (data: RecurrenceFormValues) => Promise<void>;
    onClose: () => void;
    onOpenChangeComplete?: (open: boolean) => void;
}
