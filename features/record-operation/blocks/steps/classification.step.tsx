import type { WizardStep } from "@/components/wizard";
import { SubcategoryStepSchema } from "@/domain/categories/models/category-classification.schema";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import type { SearchTokens } from "@/domain/categories/ui/blocks/category-classification/category-appearance-fields";
import { createClassificationRow } from "@/domain/categories/ui/blocks/category-classification/classification-fields";
import { createCategoryStep, createNewCategoryStep, createNewSubcategoryStep, createSubcategoryStep } from "@/domain/categories/ui/blocks/category-classification/classification-steps";
import { createNewEntitySteps } from "@/domain/categories/ui/blocks/category-classification/new-entity-steps";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";

type Step = WizardStep<PartialOperationDraft>;
const STEP_ID = "classification";

/** Os ids das telas do bloco ganham o prefixo do passo: a revisão leva ao passo pelo prefixo. */
const asStep = (step: unknown, id?: string): Step => ({ ...(step as Step), id: `${STEP_ID}.${id ?? (step as Step).id}` });

/**
 * Passo base de classificação: o bloco de `domain/categories`, o mesmo de recorrências e
 * parcelamentos. Os quatro campos ficam na raiz do rascunho, onde o bloco os lê e escreve.
 * O desktop tem três telas (escolher, nova categoria, nova subcategoria); o mobile, uma por assunto.
 */
export function classificationSteps(options: CategoryOptions, searchTokens: SearchTokens, viewport: "desktop" | "mobile"): Step[] {
    if (viewport === "desktop") {
        const main = {
            id: STEP_ID,
            title: "Categoria",
            description: "Escolha ou crie a categoria e a subcategoria.",
            schema: SubcategoryStepSchema,
            fields: [createClassificationRow(options)],
        };
        return [main as unknown as Step, asStep(createNewCategoryStep(searchTokens)), asStep(createNewSubcategoryStep(options, searchTokens))];
    }

    return [
        asStep(createCategoryStep(options)),
        ...createNewEntitySteps("category", options, searchTokens).map((step) => asStep(step)),
        asStep(createSubcategoryStep(options)),
        ...createNewEntitySteps("subcategory", options, searchTokens).map((step) => asStep(step)),
    ];
}
