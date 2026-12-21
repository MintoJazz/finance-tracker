import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import type { EntityOption } from "@/types/entity.types";

/** Opções do formulário de parcelamento: categorias/subcategorias (como em recorrências) e cartões. */
export interface InstallmentFormOptions extends CategoryOptions {
    cards: EntityOption[];
}
