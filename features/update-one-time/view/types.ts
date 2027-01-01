import type { WizardStep } from "@/components/wizard";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import type { UseRouteFormModalReturn } from "@/hooks/use-route-form-modal";
import type { EditOneTimeFormValues } from "../schemas/update-one-time.schema";
import type { OneTimeToEdit } from "../use-cases/load-one-time";

export interface EditOneTimeModalInput {
    id: number;
    oneTime: OneTimeToEdit;
    options: OperationOptions;
}

export interface EditOneTimeModalProps extends UseRouteFormModalReturn<EditOneTimeFormValues> {
    title: string;
    steps: WizardStep<EditOneTimeFormValues>[];
    initialData: EditOneTimeFormValues;
    /** Se a opção do valor pode ser desligada; com a conta já lançada, não. */
    canDropAmount: boolean;
}
