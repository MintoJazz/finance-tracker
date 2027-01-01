"use client";

import { useCallback } from "react";
import { useFormContext } from "react-hook-form";
import { useWizard } from "@/components/wizard";
import type { CategoryClassificationValues, OptionalClassificationValues } from "@/domain/categories/models/category-classification.schema";
import type { ClassificationPatch } from "@/domain/categories/core/classification-patch";

/** `hasCategory` só existe em quem pode ficar sem categoria. */
type Patch = Partial<ClassificationPatch & Pick<OptionalClassificationValues, "hasCategory">>;

/**
 * Aplica um patch de classificação no form do passo atual e no Wizard ao mesmo tempo,
 * para que os passos condicionais (nova categoria/subcategoria) apareçam na hora.
 */
export function useClassificationPatch() {
    const { setValue, getValues, formState } = useFormContext<OptionalClassificationValues>();
    const { update } = useWizard<CategoryClassificationValues>();

    const apply = useCallback(
        (patch: Patch) => {
            (Object.keys(patch) as (keyof Patch)[]).forEach((key) => {
                setValue(key, patch[key] as never, {
                    shouldDirty: true,
                    shouldValidate: formState.isSubmitted,
                });
            });
            update(patch);
        },
        [setValue, update, formState.isSubmitted]
    );

    const current = useCallback(
        (): Partial<ClassificationPatch> => ({
            categoryId: getValues("categoryId"),
            newCategory: getValues("newCategory"),
            subcategoryId: getValues("subcategoryId"),
            newSubcategory: getValues("newSubcategory"),
        }),
        [getValues]
    );

    return { apply, current };
}
