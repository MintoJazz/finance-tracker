import type { WizardStep } from "@/components/wizard";
import { NamedSubcategoryStepSchema } from "@/domain/categories/models/category-classification.schema";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import type { SearchTokens } from "@/domain/categories/ui/blocks/category-classification/category-appearance-fields";
import { createClassificationRow } from "@/domain/categories/ui/blocks/category-classification/classification-fields";
import { classificationMobileSteps, newCategoryDesktopSteps } from "@/domain/categories/ui/blocks/category-classification/generic-classification";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";

type Step = WizardStep<PartialOperationDraft>;
const STEP_ID = "classification";

/** Aqui a cor e o ícone são pedidos por uma intenção, e não por um campo do formulário. */
export const isStyled = (draft: Partial<PartialOperationDraft>) => draft.intents?.STYLE_NEW_CATEGORY != null;

/** Os ids das telas do bloco ganham o prefixo do passo: a revisão leva ao passo pelo prefixo. */
const asStep = (step: unknown): Step => ({ ...(step as Step), id: `${STEP_ID}.${(step as Step).id}` });

/**
 * Passo base de classificação no celular, uma tela por assunto: o bloco de `domain/categories`, o mesmo
 * de recorrências e parcelamentos. Os quatro campos ficam na raiz do rascunho, onde o bloco os lê e escreve.
 */
export const classificationSteps = (options: CategoryOptions, searchTokens: SearchTokens): Step[] => classificationMobileSteps(options, searchTokens, isStyled).map(asStep);

/** O mesmo passo no computador, para a base que não tem a tela de descrição e categoria: os dois campos numa tela. */
export function classificationDesktopSteps(options: CategoryOptions, searchTokens: SearchTokens): Step[] {
    const main = { id: "category", title: "Categoria", description: "Escolha em que categoria este acordo entra.", schema: NamedSubcategoryStepSchema, fields: [createClassificationRow(options)] };
    return [main, ...newCategoryDesktopSteps(options, searchTokens, isStyled)].map(asStep);
}
