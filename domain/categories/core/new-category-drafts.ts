import { createCategoryDraft, type CategoryDraft } from "@/domain/categories/models/category-classification.schema";
import { DEFAULT_CATEGORY_COLOR, DEFAULT_CATEGORY_ICON } from "@/domain/categories/models/category.schema";
import type { EntityOption } from "@/types/entity.types";
import type { ClassificationPatch } from "./classification-patch";

/** O que está sendo criado: uma subcategoria e, se ela não for para uma categoria que já existe (`parent`), a categoria também. */
export interface NewCategoryDrafts {
    parent: EntityOption | null;
    category: CategoryDraft | null;
    subcategory: CategoryDraft;
}

export const startCategoryDrafts = (name: string): NewCategoryDrafts => ({ parent: null, category: createCategoryDraft(name), subcategory: createCategoryDraft("") });

/** A categoria dela é escolhida depois. */
export const startSubcategoryDrafts = (name: string): NewCategoryDrafts => ({ parent: null, category: null, subcategory: createCategoryDraft(name) });

const lookOf = ({ parent, category }: NewCategoryDrafts) => {
    const source = category ?? parent;
    return { color: source?.color ?? DEFAULT_CATEGORY_COLOR, icon: source?.icon ?? DEFAULT_CATEGORY_ICON };
};

/** Troca a categoria; a subcategoria acompanha a cor e o ícone dela enquanto não tiver os seus. */
function follow(drafts: NewCategoryDrafts, change: Pick<NewCategoryDrafts, "parent" | "category">): NewCategoryDrafts {
    const before = lookOf(drafts);
    const next = { ...drafts, ...change };
    const after = lookOf(next);
    const { color, icon } = drafts.subcategory;
    return { ...next, subcategory: { ...drafts.subcategory, color: color === before.color ? after.color : color, icon: icon === before.icon ? after.icon : icon } };
}

export const chooseParent = (drafts: NewCategoryDrafts, parent: EntityOption | null) => follow(drafts, { parent, category: null });

export const patchCategoryDraft = (drafts: NewCategoryDrafts, patch: Partial<CategoryDraft>) =>
    follow(drafts, { parent: null, category: { ...(drafts.category ?? createCategoryDraft("")), ...patch } });

export function draftsToClassification({ parent, category, subcategory }: NewCategoryDrafts): ClassificationPatch {
    return { categoryId: parent?.id ?? null, newCategory: category, subcategoryId: null, newSubcategory: subcategory };
}

/** O que já estava sendo criado, para continuar de onde parou; `null` se nada novo foi escolhido. */
export function classificationToDrafts(
    { categoryId, newCategory, newSubcategory }: Partial<ClassificationPatch>,
    categories: readonly EntityOption[],
): NewCategoryDrafts | null {
    if (!newSubcategory) return null;
    return { parent: categories.find(({ id }) => id === categoryId) ?? null, category: newCategory ?? null, subcategory: newSubcategory };
}
