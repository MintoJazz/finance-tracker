import type { EntityOption } from "@/types/entity.types";
import type {
    SubcategoryOption,
} from "@/modules/categories/models/category.schema";

/** Opções de categoria/subcategoria do formulário de recorrência. */
export interface RecurrenceCategoryOptions {
    categories: EntityOption[];
    subcategories: SubcategoryOption[];
}
