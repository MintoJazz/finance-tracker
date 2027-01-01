import type { FieldValues } from "react-hook-form";
import type { WizardStep } from "@/components/wizard";
import type { CategoryClassificationValues } from "@/domain/categories/models/category-classification.schema";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import type { FormFieldRow } from "@/types/form.types";
import type { SearchTokens } from "./category-appearance-fields";
import { createClassificationRow } from "./classification-fields";
import { createCategoryStep, createNewCategoryStep, createNewSubcategoryStep, createSubcategoryStep } from "./classification-steps";
import { createNewEntitySteps, createNewSubcategoryNameStep } from "./new-entity-steps";
import { isAppearanceOn } from "./optional-appearance";

/**
 * Classificação (categoria e subcategoria, existentes ou novas) para qualquer formulário que tenha os
 * mesmos quatro campos (`categoryId`, `subcategoryId`, `newCategory`, `newSubcategory`): o tipo do form
 * (`T`) é o de quem usa. A tradução de ícone entra por `searchTokens`.
 */

/** Categoria e subcategoria lado a lado; `className` é a grade da linha. */
export function classificationRow<T extends FieldValues>(options: CategoryOptions, className?: string): FormFieldRow<T> {
    const row = createClassificationRow(options) as unknown as FormFieldRow<T>;
    return className ? { ...row, className } : row;
}

type Step = WizardStep<CategoryClassificationValues>;
type Values = Partial<CategoryClassificationValues>;
/** Se a cor e o ícone de uma categoria nova são pedidos; num formulário, pela pílula dele. */
type IsStyled<T> = (data: Partial<T>) => boolean;

const onlyStyled = (steps: readonly Step[], isStyled: IsStyled<never>) => steps.map((step): Step => ({ ...step, when: (data: Values) => isStyled(data as never) && (step.when?.(data) ?? true) }));

/**
 * Celular: categoria → subcategoria, uma por tela. Sem a cor e o ícone, quem cria uma categoria só digita os nomes:
 * o dela vem da busca, e o da subcategoria, que nasce em branco, ganha uma tela.
 */
export function classificationMobileSteps<T extends FieldValues>(options: CategoryOptions, searchTokens: SearchTokens, isStyled: IsStyled<T> = isAppearanceOn): WizardStep<T>[] {
    const styled = isStyled as IsStyled<never>;
    return [
        createCategoryStep(options),
        ...onlyStyled(createNewEntitySteps("category", options, searchTokens), styled),
        createSubcategoryStep(options),
        ...onlyStyled(createNewEntitySteps("subcategory", options, searchTokens), styled),
        { ...createNewSubcategoryNameStep(options), when: (data: Values) => !styled(data as never) && Boolean(data.newCategory) },
    ] as unknown as WizardStep<T>[];
}

/** Computador: depois da tela com os dois campos, a cor e o ícone do que foi criado, só quando pedidos. */
export function newCategoryDesktopSteps<T extends FieldValues>(options: CategoryOptions, searchTokens: SearchTokens, isStyled: IsStyled<T> = isAppearanceOn): WizardStep<T>[] {
    return onlyStyled([createNewCategoryStep(searchTokens), createNewSubcategoryStep(options, searchTokens)], isStyled as IsStyled<never>) as unknown as WizardStep<T>[];
}
