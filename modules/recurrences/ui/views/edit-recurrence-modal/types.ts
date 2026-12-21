import type { RecurrenceFormValues } from "@/modules/recurrences/models/schemas/recurrence-form.schema";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";

export interface EditRecurrenceModalInput {
    balanceId: number;
    name: string;
    /** Categoria raiz atual (pai da subcategoria) */
    categoryId: number | null;
    /** Subcategoria atual (categoria padrão da recorrência) */
    subcategoryId: number | null;
    options: CategoryOptions;
}

export interface EditRecurrenceModalProps {
    isOpen: boolean;
    options: CategoryOptions;
    initialData: RecurrenceFormValues;
    onSubmit: (data: RecurrenceFormValues) => Promise<void>;
    onClose: () => void;
    onOpenChangeComplete?: (open: boolean) => void;
}
