import type { WizardStep } from "@/components/wizard";
import type { SearchTokens } from "@/domain/categories/ui/blocks/category-classification/category-appearance-fields";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import {
  amountField,
  dueDateFields,
  frequencySelectField,
  nameField,
  natureField,
  startDateField,
} from "@/domain/recurrences/ui/components/recurrence-form/fields";
import { createOptionalFields } from "@/features/create-recurrence/blocks/optional-fields";
import { CreateRecurrenceMainStepSchema, type CreateRecurrenceFormValues } from "@/features/create-recurrence/schemas/create-recurrence.schema";

/** Desktop: todos os campos da recorrência numa tela só; o que é opcional, em linhas que abrem por cima. */
export function createRecurrenceMainStep(
  options: OperationOptions,
  searchTokens: SearchTokens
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
      amountField,
      { row: [frequencySelectField, startDateField] },
      ...dueDateFields,
      createOptionalFields({ options, searchTokens }),
    ],
  };
}
