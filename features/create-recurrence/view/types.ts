import type { WizardStep } from "@/components/wizard";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import type { CreateRecurrenceFormValues } from "@/features/create-recurrence/schemas/create-recurrence.schema";
import type { UseRouteFormModalReturn } from "@/hooks/use-route-form-modal";

export interface CreateRecurrenceModalInput {
    options: OperationOptions;
    defaultValues?: Partial<CreateRecurrenceFormValues>;
}

export interface CreateRecurrenceModalProps extends UseRouteFormModalReturn<CreateRecurrenceFormValues> {
    steps: WizardStep<CreateRecurrenceFormValues>[];
    initialData: CreateRecurrenceFormValues;
}
