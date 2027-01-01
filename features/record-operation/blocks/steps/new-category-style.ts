import type { WizardStep } from "@/components/wizard";
import { createNewSubcategoryNameStep } from "@/domain/categories/ui/blocks/category-classification/new-entity-steps";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";

type Step = WizardStep<PartialOperationDraft>;
const isStyled = (draft: Partial<PartialOperationDraft>) => draft.intents?.STYLE_NEW_CATEGORY != null;

/** As telas de criar categoria só existem com a cor e o ícone pedidos (`STYLE_NEW_CATEGORY`): o nome já foi digitado na busca. */
export const newCategoryScreens = (screens: readonly unknown[]): Step[] =>
    (screens as Step[]).map((step) => ({ ...step, when: (draft) => isStyled(draft) && (step.when?.(draft) ?? true) }));

/** No celular, sem elas, resta o nome da subcategoria de uma categoria nova, que nasce em branco. */
export const newSubcategoryNameScreen = (options: CategoryOptions): Step => ({
    ...(createNewSubcategoryNameStep(options) as unknown as Step),
    when: (draft) => !isStyled(draft) && Boolean(draft.newCategory),
});
