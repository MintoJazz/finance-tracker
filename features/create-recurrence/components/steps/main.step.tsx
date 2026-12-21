import type { FormFieldRow } from "@/types/form.types";
import type { WizardStep } from "@/components/wizard";
import {
  RecurrenceMainStepSchema,
  type RecurrenceFormValues,
} from "@/modules/recurrences/models/schemas/recurrence-form.schema";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import {
  amountField,
  deadlineFields,
  frequencySelectField,
  nameField,
  natureField,
  startDateField,
} from "@/domain/recurrences/ui/components/recurrence-form/fields";
import { createClassificationRow } from "@/domain/categories/ui/blocks/category-classification/classification-fields";

/** Desktop: todos os campos da recorrência numa tela só. */
export function createRecurrenceMainStep(
  options: CategoryOptions
): WizardStep<RecurrenceFormValues> {
  return {
    id: "main",
    title: "Nova Recorrência",
    description:
      "Cadastre um compromisso financeiro recorrente para acompanhar pagamentos e projeções.",
    schema: RecurrenceMainStepSchema,
    fields: [
      natureField,
      nameField,
      createClassificationRow(options) as unknown as FormFieldRow<RecurrenceFormValues>,
      amountField,
      { row: [frequencySelectField, startDateField] },
      ...deadlineFields,
    ],
  };
}
