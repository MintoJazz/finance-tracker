import type { FormFieldRow } from "@/types/form.types";
import type { WizardStep } from "@/components/wizard";
import { CreateRecurrenceMainStepSchema, type CreateRecurrenceFormValues } from "@/features/create-recurrence/schemas/create-recurrence.schema";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import {
  amountField,
  deadlineFields,
  frequencySelectField,
  nameField,
  natureField,
  startDateField,
} from "@/domain/recurrences/ui/components/recurrence-form/fields";
import { createPaymentMethodField } from "@/features/create-recurrence/components/payment-method-field";
import { createClassificationRow } from "@/domain/categories/ui/blocks/category-classification/classification-fields";

/** Desktop: todos os campos da recorrência numa tela só. */
export function createRecurrenceMainStep(
  options: OperationOptions
): WizardStep<CreateRecurrenceFormValues> {
  return {
    id: "main",
    title: "Nova Recorrência",
    description:
      "Cadastre um compromisso financeiro recorrente para acompanhar pagamentos e projeções.",
    schema: CreateRecurrenceMainStepSchema,
    fields: [
      natureField,
      nameField,
      createClassificationRow(options, true) as unknown as FormFieldRow<CreateRecurrenceFormValues>,
      amountField,
      createPaymentMethodField(options.accounts, "compact"),
      { row: [frequencySelectField, startDateField] },
      ...deadlineFields,
    ],
  };
}
