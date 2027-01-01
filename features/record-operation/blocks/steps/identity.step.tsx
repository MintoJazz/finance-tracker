import type { WizardStep } from "@/components/wizard";
import { SubcategoryStepSchema } from "@/domain/categories/models/category-classification.schema";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import type { SearchTokens } from "@/domain/categories/ui/blocks/category-classification/category-appearance-fields";
import { createClassificationRow } from "@/domain/categories/ui/blocks/category-classification/classification-fields";
import { createNewCategoryStep, createNewSubcategoryStep } from "@/domain/categories/ui/blocks/category-classification/classification-steps";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import { detailsForm } from "./details.step";
import { newCategoryScreens, newSubcategoryNameScreen } from "./new-category-style";

type Step = WizardStep<PartialOperationDraft>;
export const IDENTITY_STEP_ID = "identity";

/**
 * Passo base do computador: o que é a operação. A descrição, a data e a classificação, quando pedida, numa tela;
 * criar uma categoria abre em seguida a tela do que faltar dela.
 */
export function identitySteps(options: CategoryOptions, searchTokens: SearchTokens, withDescription: boolean, futureRefusal: string | null, withClassification = true): Step[] {
    const details = detailsForm(withDescription, futureRefusal);
    if (!withClassification) {
        return [{ id: IDENTITY_STEP_ID, title: "Descrição e Data", description: "Identifique a operação e quando ela ocorre.", schema: details.schema, fields: [{ row: details.fields }] } as unknown as Step];
    }
    const identity = {
        id: IDENTITY_STEP_ID,
        title: "Descrição e Categoria",
        description: "Identifique a operação, quando ela ocorre e em que categoria entra.",
        schema: details.schema.and(SubcategoryStepSchema),
        fields: [{ row: details.fields }, createClassificationRow(options)],
    };
    const created = [...newCategoryScreens([createNewCategoryStep(searchTokens), createNewSubcategoryStep(options, searchTokens)]), newSubcategoryNameScreen(options)].map((step) => ({ ...step, id: `${IDENTITY_STEP_ID}.${step.id}` }));
    return [identity, ...created] as unknown as Step[];
}
