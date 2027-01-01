import type { FormFieldItem } from "@/types/form.types";
import { wizardOptionsField, type WizardStep } from "@/components/wizard";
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
import { AMOUNT_OPTION } from "@/domain/recurrences/ui/components/recurrence-form/amount-option";
import { createPaymentMethodField } from "@/features/create-recurrence/components/payment-method-field";
import { PAYMENT_METHOD_OPTION } from "@/domain/operations/ui/components/payment-method-option";
import { APPEARANCE_OPTION } from "@/domain/categories/ui/blocks/category-classification/optional-appearance";
import { CATEGORY_OPTION, optionalClassificationRow } from "@/domain/categories/ui/blocks/category-classification/optional-classification";

/** Desktop: todos os campos da recorrência numa tela só. */
export function createRecurrenceMainStep(
  options: OperationOptions
): WizardStep<CreateRecurrenceFormValues> {
  const paymentMethodField: FormFieldItem<CreateRecurrenceFormValues> = { ...createPaymentMethodField(options.accounts, "compact"), hidden: ({ hasPaymentMethod }) => !hasPaymentMethod };
  return {
    id: "main",
    title: "Nova Recorrência",
    description:
      "Cadastre um compromisso financeiro recorrente para acompanhar pagamentos e projeções.",
    schema: CreateRecurrenceMainStepSchema,
    fields: [
      natureField,
      nameField,
      wizardOptionsField([APPEARANCE_OPTION, CATEGORY_OPTION, PAYMENT_METHOD_OPTION, AMOUNT_OPTION]),
      optionalClassificationRow(options),
      paymentMethodField,
      amountField,
      { row: [frequencySelectField, startDateField] },
      ...deadlineFields,
    ],
  };
}
