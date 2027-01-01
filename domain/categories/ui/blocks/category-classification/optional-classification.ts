import { Tag } from "lucide-react";
import type { FieldValues } from "react-hook-form";
import type { WizardOption, WizardStep } from "@/components/wizard";
import type { OptionalClassificationValues } from "@/domain/categories/models/category-classification.schema";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import type { FormField } from "@/types/form.types";
import type { SearchTokens } from "./category-appearance-fields";
import { createClassificationRow } from "./classification-fields";
import { classificationMobileSteps, newCategoryDesktopSteps } from "./generic-classification";

/** A opção da categoria, com o mesmo texto em todo formulário de acordo. */
export const CATEGORY_OPTION = {
    key: "hasCategory",
    label: "Escolher categoria",
    icon: Tag,
    description: "Sem ela, a categoria é pedida ao registrar o pagamento.",
} satisfies WizardOption;

/** Como a revisão mostra o acordo que ficou sem categoria. */
export const NO_CATEGORY_TEXT = "Escolher ao pagar";

/** Computador: a linha "Categoria | Subcategoria", só com a opção ligada. */
export const optionalClassificationRow = <T extends FieldValues>(options: CategoryOptions) =>
    ({ ...createClassificationRow(options), hidden: ({ hasCategory }: OptionalClassificationValues) => !hasCategory }) as unknown as FormField<T>;

/** As telas de categoria só existem com a opção ligada. */
const onlyWithCategory = <T extends FieldValues>(steps: readonly WizardStep<T>[]): WizardStep<T>[] =>
    steps.map((step) => ({ ...step, when: (data: Partial<T>) => Boolean(data.hasCategory) && (step.when?.(data) ?? true) }));

export const optionalClassificationMobileSteps = <T extends FieldValues>(options: CategoryOptions, searchTokens: SearchTokens) => onlyWithCategory(classificationMobileSteps<T>(options, searchTokens));
export const optionalNewCategoryDesktopSteps = <T extends FieldValues>(options: CategoryOptions, searchTokens: SearchTokens) => onlyWithCategory(newCategoryDesktopSteps<T>(options, searchTokens));
