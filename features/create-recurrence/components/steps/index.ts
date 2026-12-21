import { translateIconSearchAction } from "@/features/icon-search/actions/translate-icon-search.action";
import type { WizardStep } from "@/components/wizard";
import type { RecurrenceFormValues } from "@/modules/recurrences/models/schemas/recurrence-form.schema";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import { recurrenceBasicsStep } from "@/features/create-recurrence/components/steps/basics.step";
import { recurrenceValuesStep } from "@/features/create-recurrence/components/steps/values.step";
import { recurrenceDeadlinesStep } from "@/features/create-recurrence/components/steps/deadlines.step";
import { createRecurrenceReviewStep } from "@/features/create-recurrence/components/steps/review.step";
import { createRecurrenceMainStep } from "@/features/create-recurrence/components/steps/main.step";
import {
  createCategoryStep,
  createNewCategoryStep,
  createNewSubcategoryStep,
  createSubcategoryStep,
} from "@/domain/categories/ui/blocks/category-classification/classification-steps";
import { createNewEntitySteps } from "@/domain/categories/ui/blocks/category-classification/new-entity-steps";

const asStep = (step: unknown) => step as WizardStep<RecurrenceFormValues>;

export * from "@/features/create-recurrence/components/steps/basics.step";
export * from "@/features/create-recurrence/components/steps/values.step";
export * from "@/features/create-recurrence/components/steps/deadlines.step";
export * from "@/features/create-recurrence/components/steps/review.step";
export * from "@/features/create-recurrence/components/steps/main.step";
export * from "@/features/update-recurrence/components/steps";

/** Mobile: um assunto por tela; criar categoria/subcategoria adiciona 3 passos cada (nome, cor, ícone). */
export function buildRecurrenceMobileSteps(
  options: CategoryOptions
): WizardStep<RecurrenceFormValues>[] {
  return [
    recurrenceBasicsStep,
    asStep(createCategoryStep(options)),
    ...createNewEntitySteps("category", options, translateIconSearchAction).map(asStep),
    asStep(createSubcategoryStep(options)),
    ...createNewEntitySteps("subcategory", options, translateIconSearchAction).map(asStep),
    recurrenceValuesStep,
    recurrenceDeadlinesStep,
    createRecurrenceReviewStep(options),
  ];
}

/** Desktop: 1 passo; criar categoria/subcategoria adiciona até 2 passos. */
export function buildRecurrenceDesktopSteps(
  options: CategoryOptions
): WizardStep<RecurrenceFormValues>[] {
  return [
    createRecurrenceMainStep(options),
    asStep(createNewCategoryStep(translateIconSearchAction)),
    asStep(createNewSubcategoryStep(options, translateIconSearchAction)),
  ];
}
