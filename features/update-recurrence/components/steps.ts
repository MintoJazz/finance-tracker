import { translateIconSearchAction } from "@/features/icon-search/actions/translate-icon-search.action";
import type { FormFieldRow } from "@/types/form.types";
import type { WizardStep } from "@/components/wizard";
import { RecurrenceEditStepSchema } from "@/modules/recurrences/models/schemas/recurrence-edit.schema";
import type { RecurrenceFormValues } from "@/modules/recurrences/models/schemas/recurrence-form.schema";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import { createNameField, nameField } from "@/domain/recurrences/ui/components/recurrence-form/fields";
import { createClassificationRow } from "@/domain/categories/ui/blocks/category-classification/classification-fields";
import { recurrenceEditNameStepSchema } from "@/features/update-recurrence/components/edit.schemas";
import {
  createCategoryStep,
  createNewCategoryStep,
  createNewSubcategoryStep,
  createSubcategoryStep,
} from "@/domain/categories/ui/blocks/category-classification/classification-steps";
import { createNewEntitySteps } from "@/domain/categories/ui/blocks/category-classification/new-entity-steps";

type Step = WizardStep<RecurrenceFormValues>;
const asStep = (step: unknown) => step as Step;

/** Desktop: nome + categoria/subcategoria numa tela só. */
export function createRecurrenceEditMainStep(options: CategoryOptions): Step {
  return {
    id: "main",
    title: "Editar recorrência",
    description: "Renomeie a recorrência ou troque a categoria padrão.",
    schema: RecurrenceEditStepSchema as unknown as Step["schema"],
    fields: [nameField, createClassificationRow(options) as unknown as FormFieldRow<RecurrenceFormValues>],
  };
}

export function buildRecurrenceEditDesktopSteps(options: CategoryOptions): Step[] {
  return [
    createRecurrenceEditMainStep(options),
    asStep(createNewCategoryStep(translateIconSearchAction)),
    asStep(createNewSubcategoryStep(options, translateIconSearchAction)),
  ];
}

/** Mobile: nome → categoria → subcategoria (criar nova adiciona seus passos). */
export function buildRecurrenceEditMobileSteps(
  options: CategoryOptions,
  submitText = "Salvar alterações"
): Step[] {
  const steps: Step[] = [
    {
      id: "basics",
      title: "Nome",
      schema: recurrenceEditNameStepSchema,
      fields: [createNameField("Ex: Aluguel, Internet...", "h-9 text-sm")],
    },
    asStep(createCategoryStep(options)),
    ...createNewEntitySteps("category", options, translateIconSearchAction).map(asStep),
    asStep(createSubcategoryStep(options)),
    ...createNewEntitySteps("subcategory", options, translateIconSearchAction).map(asStep),
  ];
  // O último passo possível é sempre o de subcategoria ou a criação dela
  const last = steps.length - 1;
  steps[last] = { ...steps[last], submitText };
  return steps;
}
