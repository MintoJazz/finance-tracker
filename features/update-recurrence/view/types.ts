import type { WizardStep } from "@/components/wizard";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import type { PaymentMethod } from "@/domain/agreements/models/payment-method.schema";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import type { EditRecurrenceFormValues } from "@/features/update-recurrence/schemas/update-recurrence.schema";
import type { UseRouteFormModalReturn } from "@/hooks/use-route-form-modal";

export interface EditRecurrenceModalInput {
    id: number;
    name: string;
    /** Categoria raiz atual (pai da subcategoria) */
    categoryId: number | null;
    /** Subcategoria atual (categoria padrão da recorrência) */
    subcategoryId: number | null;
    direction: RecurrenceSummary["direction"];
    /** O meio sugerido hoje; pode estar arquivado e fora das opções. */
    paymentMethod: PaymentMethod | null;
    options: OperationOptions;
}

export interface EditRecurrenceModalProps extends UseRouteFormModalReturn<EditRecurrenceFormValues> {
    steps: WizardStep<EditRecurrenceFormValues>[];
    initialData: EditRecurrenceFormValues;
}
