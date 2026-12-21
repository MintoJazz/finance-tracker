import { translateIconSearchAction } from "@/features/icon-search/actions/translate-icon-search.action";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import {
  classificationCategoryStep,
  classificationNewCategoryStep,
  classificationNewEntitySteps,
  classificationNewSubcategoryStep,
  classificationSubcategoryStep,
} from "@/domain/categories/ui/blocks/category-classification/generic-classification";
import type { InstallmentFormValues } from "@/features/create-installment/schemas/create-installment.schema";

/** Passos de classificação do formulário de criação; a tradução de ícone vem da action da feature. */
export const installmentCategoryStep = (o: CategoryOptions) => classificationCategoryStep<InstallmentFormValues>(o);
export const installmentSubcategoryStep = (o: CategoryOptions) => classificationSubcategoryStep<InstallmentFormValues>(o);
export const installmentNewCategoryStep = () => classificationNewCategoryStep<InstallmentFormValues>(translateIconSearchAction);
export const installmentNewSubcategoryStep = (o: CategoryOptions) =>
  classificationNewSubcategoryStep<InstallmentFormValues>(o, translateIconSearchAction);
export const installmentNewEntitySteps = (entity: "category" | "subcategory", o: CategoryOptions) =>
  classificationNewEntitySteps<InstallmentFormValues>(entity, o, translateIconSearchAction);
