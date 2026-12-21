import type { FormFieldRow } from "@/types/form.types";
import type { WizardStep } from "@/components/wizard";
import { RecurrenceFormBaseSchema } from "@/domain/recurrences/models/recurrence-form.schema";
import { RecurrenceEditStepSchema, type EditRecurrenceFormValues } from "@/features/update-recurrence/schemas/update-recurrence.schema";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import type { SearchTokens } from "@/domain/categories/ui/blocks/category-classification/category-appearance-fields";
import { createNameField, nameField } from "@/domain/recurrences/ui/components/recurrence-form/fields";
import { createClassificationRow } from "@/domain/categories/ui/blocks/category-classification/classification-fields";
import {
  createCategoryStep,
  createNewCategoryStep,
  createNewSubcategoryStep,
  createSubcategoryStep,
} from "@/domain/categories/ui/blocks/category-classification/classification-steps";
import { createNewEntitySteps } from "@/domain/categories/ui/blocks/category-classification/new-entity-steps";

const recurrenceEditNameStepSchema = RecurrenceFormBaseSchema.pick({ name: true });

type Step = WizardStep<EditRecurrenceFormValues>;
const asStep = (step: unknown) => step as Step;

/** Desktop: nome + categoria/subcategoria numa tela só. */
export function createRecurrenceEditMainStep(options: CategoryOptions): Step {
  return {
    id: "main",
    title: "Editar recorrência",
    description: "Renomeie a recorrência ou troque a categoria padrão.",
    schema: RecurrenceEditStepSchema as unknown as Step["schema"],
    fields: [
      nameField as unknown as FormFieldRow<EditRecurrenceFormValues>,
      createClassificationRow(options) as unknown as FormFieldRow<EditRecurrenceFormValues>,
    ],
  };
}

export function buildRecurrenceEditDesktopSteps(options: CategoryOptions, searchTokens: SearchTokens): Step[] {
  return [
    createRecurrenceEditMainStep(options),
    asStep(createNewCategoryStep(searchTokens)),
    asStep(createNewSubcategoryStep(options, searchTokens)),
  ];
}

/** Mobile: nome → categoria → subcategoria (criar nova adiciona seus passos). */
export function buildRecurrenceEditMobileSteps(options: CategoryOptions, searchTokens: SearchTokens, submitText = "Salvar alterações"): Step[] {
  const steps: Step[] = [
    {
      id: "basics",
      title: "Nome",
      schema: recurrenceEditNameStepSchema,
      fields: [createNameField("Ex: Aluguel, Internet...", "h-9 text-sm") as unknown as FormFieldRow<EditRecurrenceFormValues>],
    },
    asStep(createCategoryStep(options)),
    ...createNewEntitySteps("category", options, searchTokens).map(asStep),
    asStep(createSubcategoryStep(options)),
    ...createNewEntitySteps("subcategory", options, searchTokens).map(asStep),
  ];
  // O último passo possível é sempre o de subcategoria ou a criação dela
  const last = steps.length - 1;
  steps[last] = { ...steps[last], submitText };
  return steps;
}
