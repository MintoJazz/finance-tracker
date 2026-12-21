import type { CategoryEntity } from "../models/category.schema";
import {
  CategoryDomainError,
  InvalidHierarchyLevelError,
  ParentCategoryArchivedError,
} from "./category-errors";

/** Categoria raiz existente: precisa existir, ser raiz e estar ativa. */
export function validateExistingCategory(category: CategoryEntity | null): CategoryEntity {
  if (!category) {
    throw new CategoryDomainError("Categoria não encontrada.", "CATEGORY_NOT_FOUND");
  }
  if (category.parentId !== null) {
    throw new CategoryDomainError("A categoria informada é uma subcategoria.", "CATEGORY_IS_SUBCATEGORY");
  }
  if (category.removedAt !== null || category.isArchived) {
    throw new CategoryDomainError("A categoria selecionada está arquivada.", "CATEGORY_ARCHIVED");
  }
  return category;
}

/**
 * Subcategoria existente: precisa existir, ter pai, estar ativa e,
 * quando a categoria foi informada, pertencer a ela.
 */
export function validateExistingSubcategory(
  subcategory: CategoryEntity | null,
  expectedCategoryId?: number | null
): CategoryEntity {
  if (!subcategory) {
    throw new CategoryDomainError("Subcategoria não encontrada.", "SUBCATEGORY_NOT_FOUND");
  }
  if (subcategory.parentId === null) {
    throw new CategoryDomainError("A subcategoria informada é uma categoria raiz.", "SUBCATEGORY_IS_ROOT");
  }
  if (subcategory.removedAt !== null || subcategory.isArchived) {
    throw new CategoryDomainError("A subcategoria selecionada está arquivada.", "SUBCATEGORY_ARCHIVED");
  }
  if (expectedCategoryId != null && subcategory.parentId !== expectedCategoryId) {
    throw new CategoryDomainError(
      "A subcategoria não pertence à categoria selecionada.",
      "SUBCATEGORY_PARENT_MISMATCH"
    );
  }
  return subcategory;
}

/**
 * Criação de categoria ou subcategoria. Hierarquia máxima de um nível
 * (subcategoria não pode ter filhas).
 */
export function validateCanCreateCategory(
  data: { name: string; parentId?: number | null },
  parent?: CategoryEntity | null
): void {
  if (!data.name.trim()) {
    throw new CategoryDomainError("O nome da categoria é obrigatório.", "EMPTY_NAME");
  }

  if (!data.parentId) return;

  if (!parent) {
    throw new CategoryDomainError("Categoria pai não encontrada no contexto atual.", "PARENT_NOT_FOUND");
  }
  if (parent.parentId !== null) {
    throw new InvalidHierarchyLevelError("Não é permitido criar subcategorias dentro de outra subcategoria.");
  }
  if (parent.removedAt !== null || parent.isArchived) {
    throw new ParentCategoryArchivedError("Não é permitido criar subcategorias sob uma categoria arquivada.");
  }
}
