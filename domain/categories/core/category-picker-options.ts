import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import type { EntityOption } from "@/types/entity.types";

/** As categorias para escolher, com as subcategorias no texto de apoio, que a busca também encontra. */
export const toCategoryOptions = ({ categories, subcategories }: CategoryOptions) =>
    categories.map(({ id, name, icon, color }) => ({
        id,
        label: name,
        detail: subcategories.filter(({ parentId }) => parentId === id).map((item) => item.name).join(", "),
        icon,
        color,
        opensMore: true,
    }));

/** As subcategorias de uma categoria, com a aparência dela em quem não tem a sua. */
export const toSubcategoryOptions = ({ subcategories }: CategoryOptions, parent: EntityOption) =>
    subcategories
        .filter(({ parentId }) => parentId === parent.id)
        .map(({ id, name, icon, color }) => ({ id, label: name, icon: icon ?? parent.icon, color: color ?? parent.color }));
