import type { CategoryOptions, SubcategoryOption } from "@/domain/categories/models/category.schema";

export interface SubcategoryGroup {
    label: string;
    items: (SubcategoryOption & { label: string })[];
}

/** As subcategorias debaixo da categoria de cada uma, na ordem das categorias. Categoria vazia não aparece: não há o que escolher nela. */
export function groupSubcategories({ categories, subcategories }: CategoryOptions): SubcategoryGroup[] {
    return categories
        .map(({ id, name, icon, color }) => ({
            label: name,
            items: subcategories.filter(({ parentId }) => parentId === id).map((item) => ({ ...item, label: item.name, icon: item.icon ?? icon, color: item.color ?? color })),
        }))
        .filter(({ items }) => items.length > 0);
}
