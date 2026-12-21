import type { CategoryOptions } from "@/domain/categories/models/category.schema";

export interface CategorySelection {
    categoryId: number | null;
    subcategoryId: number | null;
}

/** A classificação atual (subcategoria ou categoria) como o par de seleção do formulário. */
export function resolveCategorySelection(currentId: number | null, options: CategoryOptions): CategorySelection {
    if (!currentId) return { categoryId: null, subcategoryId: null };

    const subcategory = options.subcategories.find((s) => s.id === currentId);
    if (subcategory) return { categoryId: subcategory.parentId, subcategoryId: subcategory.id };

    const category = options.categories.find((c) => c.id === currentId);
    if (category) return { categoryId: category.id, subcategoryId: null };

    return { categoryId: null, subcategoryId: null };
}
