import type { WizardStep } from "@/components/wizard";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import type { CreateRecurrenceFormValues } from "@/features/create-recurrence/schemas/create-recurrence.schema";
import type { UseRouteFormModalReturn } from "@/hooks/use-route-form-modal";

export interface CreateRecurrenceModalInput {
    options: CategoryOptions;
    defaultValues?: Partial<CreateRecurrenceFormValues>;
}

export interface CreateRecurrenceModalProps extends UseRouteFormModalReturn<CreateRecurrenceFormValues> {
    steps: WizardStep<CreateRecurrenceFormValues>[];
    initialData: CreateRecurrenceFormValues;
}
