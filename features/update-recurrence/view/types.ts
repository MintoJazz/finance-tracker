import type { WizardStep } from "@/components/wizard";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import type { EditRecurrenceFormValues } from "@/features/update-recurrence/schemas/update-recurrence.schema";
import type { UseRouteFormModalReturn } from "@/hooks/use-route-form-modal";

export interface EditRecurrenceModalInput {
    id: number;
    name: string;
    /** Categoria raiz atual (pai da subcategoria) */
    categoryId: number | null;
    /** Subcategoria atual (categoria padrão da recorrência) */
    subcategoryId: number | null;
    options: CategoryOptions;
}

export interface EditRecurrenceModalProps extends UseRouteFormModalReturn<EditRecurrenceFormValues> {
    steps: WizardStep<EditRecurrenceFormValues>[];
    initialData: EditRecurrenceFormValues;
}
