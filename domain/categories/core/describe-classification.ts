import type { CategoryClassificationValues } from "../models/category-classification.schema";
import type { CategoryOptions } from "../models/category.schema";

/** Nomes resolvidos para exibição (revisão, prévias). */
export function describeClassification(
    data: CategoryClassificationValues,
    options: CategoryOptions
): { category: string | null; subcategory: string | null; isNewCategory: boolean; isNewSubcategory: boolean } {
    const category =
        data.newCategory?.name ||
        options.categories.find((c) => c.id === data.categoryId)?.name ||
        null;
    const subcategory =
        data.newSubcategory?.name ||
        options.subcategories.find((s) => s.id === data.subcategoryId)?.name ||
        null;
    return {
        category,
        subcategory,
        isNewCategory: data.newCategory != null,
        isNewSubcategory: data.newSubcategory != null,
    };
}
