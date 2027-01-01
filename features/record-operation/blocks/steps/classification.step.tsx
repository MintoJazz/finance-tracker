import type { WizardStep } from "@/components/wizard";
import { SubcategoryStepSchema } from "@/domain/categories/models/category-classification.schema";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import type { SearchTokens } from "@/domain/categories/ui/blocks/category-classification/category-appearance-fields";
import { createClassificationRow } from "@/domain/categories/ui/blocks/category-classification/classification-fields";
import { createCategoryStep, createNewCategoryStep, createNewSubcategoryStep, createSubcategoryStep } from "@/domain/categories/ui/blocks/category-classification/classification-steps";
import { createNewEntitySteps } from "@/domain/categories/ui/blocks/category-classification/new-entity-steps";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import { newCategoryScreens, newSubcategoryNameScreen } from "./new-category-style";

type Step = WizardStep<PartialOperationDraft>;
const STEP_ID = "classification";

/** Os ids das telas do bloco ganham o prefixo do passo: a revisão leva ao passo pelo prefixo. */
const asStep = (step: unknown): Step => ({ ...(step as Step), id: `${STEP_ID}.${(step as Step).id}` });

/**
 * Passo base de classificação no celular, uma tela por assunto: o bloco de `domain/categories`, o mesmo
 * de recorrências e parcelamentos. Os quatro campos ficam na raiz do rascunho, onde o bloco os lê e escreve.
 */
export function classificationSteps(options: CategoryOptions, searchTokens: SearchTokens): Step[] {
    return [
        createCategoryStep(options),
        ...newCategoryScreens(createNewEntitySteps("category", options, searchTokens)),
        createSubcategoryStep(options),
        ...newCategoryScreens(createNewEntitySteps("subcategory", options, searchTokens)),
        newSubcategoryNameScreen(options),
    ].map(asStep);
}

/** O mesmo passo no computador, para a base que não tem a tela de descrição e categoria: os dois campos numa tela. */
export function classificationDesktopSteps(options: CategoryOptions, searchTokens: SearchTokens): Step[] {
    const main = { id: "category", title: "Categoria", description: "Escolha em que categoria este acordo entra.", schema: SubcategoryStepSchema, fields: [createClassificationRow(options)] };
    return [main, ...newCategoryScreens([createNewCategoryStep(searchTokens), createNewSubcategoryStep(options, searchTokens)]), newSubcategoryNameScreen(options)].map(asStep);
}
