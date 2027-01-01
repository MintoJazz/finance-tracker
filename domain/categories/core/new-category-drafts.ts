import { createCategoryDraft, type CategoryDraft } from "@/domain/categories/models/category-classification.schema";
import { DEFAULT_CATEGORY_ICON } from "@/domain/categories/models/category.schema";
import type { EntityOption } from "@/types/entity.types";
import type { ClassificationPatch } from "./classification-patch";

/** O que está sendo criado: a categoria com a primeira subcategoria ou, com `parent`, só a subcategoria. */
export type NewCategoryDrafts =
    | { parent: null; category: CategoryDraft; subcategory: CategoryDraft }
    | { parent: EntityOption; category: null; subcategory: CategoryDraft };

export function startCategoryDrafts(name: string): NewCategoryDrafts {
    const category = createCategoryDraft(name);
    return { parent: null, category, subcategory: { ...category, name: "" } };
}

/** A subcategoria nasce com a cor e o ícone da categoria dela. */
export function startSubcategoryDrafts(name: string, parent: EntityOption): NewCategoryDrafts {
    return { parent, category: null, subcategory: { ...createCategoryDraft(name, parent.color), icon: parent.icon ?? DEFAULT_CATEGORY_ICON } };
}

/** Muda a categoria nova; a subcategoria acompanha a cor e o ícone enquanto não tiver os dela. */
export function patchCategoryDraft(drafts: NewCategoryDrafts, patch: Partial<CategoryDraft>): NewCategoryDrafts {
    if (!drafts.category) return drafts;
    const { category, subcategory } = drafts;
    const next = { ...category, ...patch };
    return {
        ...drafts,
        category: next,
        subcategory: {
            ...subcategory,
            color: subcategory.color === category.color ? next.color : subcategory.color,
            icon: subcategory.icon === category.icon ? next.icon : subcategory.icon,
        },
    };
}

export function draftsToClassification({ parent, category, subcategory }: NewCategoryDrafts): ClassificationPatch {
    return { categoryId: parent?.id ?? null, newCategory: category, subcategoryId: null, newSubcategory: subcategory };
}

/** O que já estava sendo criado, para continuar de onde parou; `null` se nada novo foi escolhido. */
export function classificationToDrafts(
    { categoryId, newCategory, newSubcategory }: Partial<ClassificationPatch>,
    categories: readonly EntityOption[],
): NewCategoryDrafts | null {
    if (!newSubcategory) return null;
    if (newCategory) return { parent: null, category: newCategory, subcategory: newSubcategory };
    const parent = categories.find(({ id }) => id === categoryId);
    return parent ? { parent, category: null, subcategory: newSubcategory } : null;
}
