import type { EntityOption } from "@/types/entity.types";
import { z } from "zod";
import { EntityOptionSchema } from "@/types/entity.types";

export const DEFAULT_CATEGORY_COLOR = "#06B6D4";
export const DEFAULT_CATEGORY_ICON = "Tag";

/**
 * Identidade de uma subcategoria (DIR-ARQ-015): a única extensão de `EntityOption`, porque
 * ela não se identifica sem a categoria raiz. A categoria raiz é um `EntityOption` comum.
 */
export const SubcategoryOptionSchema = EntityOptionSchema.extend({
  parentId: z.number().int().positive(),
  parentName: z.string(),
});

export type SubcategoryOption = z.infer<typeof SubcategoryOptionSchema>;

export const CategoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "O nome da categoria é obrigatório")
    .max(50, "O nome deve ter no máximo 50 caracteres"),
  color: z.string().nullable().optional(),
  icon: z.string().nullable().optional(),
  parentId: z.number().int().positive().nullable().optional(),
});

export const CategoryEntitySchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  contextId: z.number().int().positive(),
  parentId: z.number().int().positive().nullable(),
  removedAt: z.date().nullable(),
  isArchived: z.boolean(),
});

export type CategoryEntity = z.infer<typeof CategoryEntitySchema>;

/** Opções dos seletores de classificação de um formulário. */
export interface CategoryOptions {
    categories: EntityOption[];
    subcategories: SubcategoryOption[];
}
