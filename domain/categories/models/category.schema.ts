import { z } from "zod";
import { EntityOptionSchema, type EntityOption } from "@/types/entity.types";
import type { Page } from "@/types/pagination.types";

/**
 * Identidade de uma subcategoria (DIR-ARQ-015): a única extensão de `EntityOption`, porque
 * ela não se identifica sem a categoria raiz. A categoria raiz é um `EntityOption` comum.
 */
export const SubcategoryOptionSchema = EntityOptionSchema.extend({
  parentId: z.number().int().positive(),
  parentName: z.string(),
});

export type SubcategoryOption = z.infer<typeof SubcategoryOptionSchema>;

/** Como a categoria está (DIR-ARQ-015): árvore de categorias e gaveta. */
export interface CategorySummary extends EntityOption {
  amount: number; // em centavos (ex: 184200 = R$ 1.842,00)
  isArchived: boolean;
  parentId: number | null;
  childrenCount: number; // quantidade de subcategorias filhas
  children: CategorySummary[]; // array de filhas (vazio na carga inicial, injetado ao expandir)
}

/** O que só a página da categoria mostra, além do resumo (DIR-ARQ-015). */
export interface CategoryDetails extends CategorySummary {
  parentName: string | null;
}

export interface CategoryTreeDTO {
  period: {
    from: Date;
    to: Date;
  };
  totalAmount: number;
  page: Page<CategorySummary>;
  items?: CategorySummary[];
}

export const CategoryTreeFilterSchema = z.object({
  from: z.date().optional(),
  to: z.date().optional(),
  search: z.string().optional(),
  pageRequest: z
    .object({
      page: z.number().int().positive(),
      pageSize: z.number().int().positive(),
    })
    .optional(),
});

export type CategoryTreeFilter = z.infer<typeof CategoryTreeFilterSchema>;

export const DEFAULT_CATEGORY_COLOR = "#06B6D4";
export const DEFAULT_CATEGORY_ICON = "Tag";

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

export type CategoryFormValues = z.infer<typeof CategoryFormSchema>;

export const CreateCategorySchema = CategoryFormSchema;
export type CreateCategoryFormValues = z.infer<typeof CreateCategorySchema>;

export const UpdateCategorySchema = CategoryFormSchema.extend({
  id: z.number().int().positive("ID da categoria inválido"),
});
export type UpdateCategoryInput = z.infer<typeof UpdateCategorySchema>;

export const CategoryEntitySchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  contextId: z.number().int().positive(),
  parentId: z.number().int().positive().nullable(),
  removedAt: z.date().nullable(),
  isArchived: z.boolean(),
});

export type CategoryEntity = z.infer<typeof CategoryEntitySchema>;

export const ArchiveCategorySchema = z.object({
  id: z.number().int().positive("ID da categoria inválido"),
});

export type ArchiveCategoryInput = z.infer<typeof ArchiveCategorySchema>;

export const ArchiveCategoryResultSchema = z.object({
  id: z.number(),
  name: z.string(),
  archivedSubcategoriesCount: z.number().int().nonnegative(),
});

export type ArchiveCategoryResult = z.infer<typeof ArchiveCategoryResultSchema>;

export const ArchiveSubcategorySchema = z.object({
  id: z.number().int().positive("ID da subcategoria inválido"),
});

export type ArchiveSubcategoryInput = z.infer<typeof ArchiveSubcategorySchema>;

export const ArchiveSubcategoryResultSchema = z.object({
  id: z.number(),
  name: z.string(),
});

export type ArchiveSubcategoryResult = z.infer<typeof ArchiveSubcategoryResultSchema>;

export const RestoreCategorySchema = z.object({
  id: z.number().int().positive("ID da categoria inválido"),
});

export type RestoreCategoryInput = z.infer<typeof RestoreCategorySchema>;

export const RestoreCategoryResultSchema = z.object({
  id: z.number(),
  name: z.string(),
  remainingArchivedSubcategoriesCount: z.number().int().nonnegative().optional(),
});

export type RestoreCategoryResult = z.infer<typeof RestoreCategoryResultSchema>;

export const RestoreSubcategorySchema = z.object({
  id: z.number().int().positive("ID da subcategoria inválido"),
});

export type RestoreSubcategoryInput = z.infer<typeof RestoreSubcategorySchema>;

export const RestoreSubcategoryResultSchema = z.object({
  id: z.number(),
  name: z.string(),
});

export type RestoreSubcategoryResult = z.infer<typeof RestoreSubcategoryResultSchema>;

export const ArchivedSubcategorySchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
});

export type ArchivedSubcategory = z.infer<typeof ArchivedSubcategorySchema>;

export const ArchivedCategoryGroupSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  archived: z.boolean(),
  children: z.array(ArchivedSubcategorySchema),
});

export type ArchivedCategoryGroup = z.infer<typeof ArchivedCategoryGroupSchema>;

/**
 * Busca recursivamente uma categoria pelo ID na árvore de categorias.
 */
export function findCategoryInTree(items: CategorySummary[], id: number): CategorySummary | null {
  for (const item of items) {
    if (item.id === id) return item;
    if (item.children && item.children.length > 0) {
      const found = findCategoryInTree(item.children, id);
      if (found) return found;
    }
  }
  return null;
}
