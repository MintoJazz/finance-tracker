import { translateIconSearchAction } from "@/features/icon-search/actions/translate-icon-search.action";
import type { WizardStep } from "@/components/wizard";
import type { RecurrenceFormValues } from "@/modules/recurrences/models/schemas/recurrence-form.schema";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import { recurrenceBasicsStep } from "./basics.step";
import { recurrenceValuesStep } from "./values.step";
import { recurrenceDeadlinesStep } from "./deadlines.step";
import { createRecurrenceReviewStep } from "./review.step";
import { createRecurrenceMainStep } from "./main.step";
import {
  createCategoryStep,
  createNewCategoryStep,
  createNewSubcategoryStep,
  createSubcategoryStep,
} from "@/domain/categories/ui/blocks/category-classification/classification-steps";
import { createNewEntitySteps } from "@/domain/categories/ui/blocks/category-classification/new-entity-steps";

const asStep = (step: unknown) => step as WizardStep<RecurrenceFormValues>;

export * from "./basics.step";
export * from "./values.step";
export * from "./deadlines.step";
export * from "./review.step";
export * from "./main.step";
export * from "./edit.steps";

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
