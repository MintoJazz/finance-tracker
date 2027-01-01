"use client";

import { Sparkles, Tag } from "lucide-react";
import { OptionPills } from "@/components/option-pills";
import { useWizard, type WizardStep } from "@/components/wizard";
import type { CategoryClassificationValues, OptionalClassificationValues } from "@/domain/categories/models/category-classification.schema";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import type { FormField } from "@/types/form.types";
import { createClassificationRow } from "./classification-fields";

/** O texto da opção, o mesmo em todo formulário de acordo. */
export const CATEGORY_OPTION = {
    label: "Escolher categoria",
    icon: Tag,
    description: "Sem ela, a categoria é pedida ao registrar o pagamento.",
};

/** Como a revisão mostra o acordo que ficou sem categoria. */
export const NO_CATEGORY_TEXT = "Escolher ao pagar";

/** A pílula que liga e desliga a categoria. `steps` limita as telas em que ela aparece; sem ele, aparece sempre. */
export function CategoryOption({ steps }: { steps?: readonly string[] }) {
    const { data, step, update } = useWizard<OptionalClassificationValues>();
    if (steps && !steps.includes(step.id)) return null;

    const active = Boolean(data.hasCategory);
    return (
        <OptionPills
            options={[{ key: "category", ...CATEGORY_OPTION, active }]}
            onSelect={() => update({ hasCategory: !active })}
            label="Opções:"
            labelIcon={Sparkles}
            ariaLabel="Opções adicionais do formulário"
        />
    );
}

/** Computador: a opção e, com ela ligada, a linha "Categoria | Subcategoria". */
export const createOptionalClassificationFields = (options: CategoryOptions): FormField<OptionalClassificationValues>[] => [
    { name: "hasCategory", children: () => <CategoryOption /> },
    { ...createClassificationRow(options), hidden: ({ hasCategory }: OptionalClassificationValues) => !hasCategory } as unknown as FormField<OptionalClassificationValues>,
];

/** As telas de categoria só existem com a opção ligada. */
export const onlyWithCategory = (steps: readonly WizardStep<CategoryClassificationValues>[]) =>
    steps.map((step) => ({ ...step, when: (data: Partial<OptionalClassificationValues>) => Boolean(data.hasCategory) && (step.when?.(data) ?? true) }));
