import { translateIconSearchAction } from "@/features/icon-search/actions/translate-icon-search.action";
import type { WizardStep } from "@/components/wizard";
import type { InstallmentFormValues } from "@/modules/installments/models/schemas/installment-form.schema";
import type { InstallmentFormOptions } from "@/modules/installments/models/schemas/installment-form-options.schema";
import {
  createCategoryStep,
  createNewCategoryStep,
  createNewSubcategoryStep,
  createSubcategoryStep,
} from "@/domain/categories/ui/blocks/category-classification/classification-steps";
import { createNewEntitySteps } from "@/domain/categories/ui/blocks/category-classification/new-entity-steps";

/**
 * Passos de categoria/subcategoria (existente ou nova) reaproveitados de recorrências:
 * os dados do form têm exatamente os mesmos quatro campos de classificação.
 */
type Step = WizardStep<InstallmentFormValues>;
const as = (s: unknown) => s as Step;
const asList = (s: unknown) => s as Step[];

export const installmentCategoryStep = (o: InstallmentFormOptions) =>
  as(createCategoryStep(o));
export const installmentSubcategoryStep = (o: InstallmentFormOptions) =>
  as(createSubcategoryStep(o));
export const installmentNewCategoryStep = () =>
  as(createNewCategoryStep(translateIconSearchAction));
export const installmentNewSubcategoryStep = (o: InstallmentFormOptions) =>
  as(createNewSubcategoryStep(o, translateIconSearchAction));
export const installmentNewEntitySteps = (
  entity: "category" | "subcategory",
  o: InstallmentFormOptions
) => asList(createNewEntitySteps(entity, o, translateIconSearchAction));
