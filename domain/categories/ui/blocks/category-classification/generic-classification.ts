import type { FieldValues } from "react-hook-form";
import type { WizardStep } from "@/components/wizard";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import type { FormFieldRow } from "@/types/form.types";
import type { SearchTokens } from "./category-appearance-fields";
import { createClassificationRow } from "./classification-fields";
import {
    createCategoryStep,
    createNewCategoryStep,
    createNewSubcategoryStep,
    createSubcategoryStep,
} from "./classification-steps";
import { createNewEntitySteps } from "./new-entity-steps";

/**
 * Classificação (categoria e subcategoria, existentes ou novas) para qualquer formulário que tenha os
 * mesmos quatro campos (`categoryId`, `subcategoryId`, `newCategory`, `newSubcategory`): o tipo do form
 * (`T`) é o de quem usa. A tradução de ícone entra por `searchTokens`.
 */
const one = <T extends FieldValues>(step: unknown) => step as WizardStep<T>;
const many = <T extends FieldValues>(steps: unknown) => steps as WizardStep<T>[];

/** Categoria e subcategoria lado a lado; `className` é a grade da linha. */
export function classificationRow<T extends FieldValues>(options: CategoryOptions, className?: string): FormFieldRow<T> {
    const row = createClassificationRow(options) as unknown as FormFieldRow<T>;
    return className ? { ...row, className } : row;
}

export const classificationCategoryStep = <T extends FieldValues>(o: CategoryOptions) => one<T>(createCategoryStep(o));
export const classificationSubcategoryStep = <T extends FieldValues>(o: CategoryOptions) => one<T>(createSubcategoryStep(o));
export const classificationNewCategoryStep = <T extends FieldValues>(tokens: SearchTokens) => one<T>(createNewCategoryStep(tokens));
export const classificationNewSubcategoryStep = <T extends FieldValues>(o: CategoryOptions, tokens: SearchTokens) =>
    one<T>(createNewSubcategoryStep(o, tokens));
export const classificationNewEntitySteps = <T extends FieldValues>(entity: "category" | "subcategory", o: CategoryOptions, tokens: SearchTokens) =>
    many<T>(createNewEntitySteps(entity, o, tokens));
