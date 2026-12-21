import { describe, expect, it } from "vitest";
import type { CategoryEntity } from "../models/category.schema";
import { CategoryDomainError } from "./category-errors";
import {
  validateCanCreateCategory,
  validateExistingCategory,
  validateExistingSubcategory,
} from "./category-rules";

const entity = (id: number, parentId: number | null, archived = false): CategoryEntity => ({
  id,
  name: `cat-${id}`,
  contextId: 100,
  parentId,
  removedAt: archived ? new Date("2026-01-01T00:00:00Z") : null,
  isArchived: archived,
});

const codeOf = (work: () => unknown) => {
  try {
    work();
  } catch (error) {
    expect(error).toBeInstanceOf(CategoryDomainError);
    return (error as CategoryDomainError).code;
  }
  return null;
};

describe("categoria existente", () => {
  it("aceita raiz ativa", () => {
    expect(validateExistingCategory(entity(1, null)).id).toBe(1);
  });

  it("recusa inexistente, subcategoria e arquivada", () => {
    expect(codeOf(() => validateExistingCategory(null))).toBe("CATEGORY_NOT_FOUND");
    expect(codeOf(() => validateExistingCategory(entity(11, 1)))).toBe("CATEGORY_IS_SUBCATEGORY");
    expect(codeOf(() => validateExistingCategory(entity(1, null, true)))).toBe("CATEGORY_ARCHIVED");
  });
});

describe("subcategoria existente", () => {
  it("aceita ativa, com ou sem categoria informada", () => {
    expect(validateExistingSubcategory(entity(11, 1), 1).id).toBe(11);
    expect(validateExistingSubcategory(entity(11, 1)).id).toBe(11);
  });

  it("recusa inexistente, raiz, arquivada e de outra categoria", () => {
    expect(codeOf(() => validateExistingSubcategory(null))).toBe("SUBCATEGORY_NOT_FOUND");
    expect(codeOf(() => validateExistingSubcategory(entity(1, null)))).toBe("SUBCATEGORY_IS_ROOT");
    expect(codeOf(() => validateExistingSubcategory(entity(11, 1, true)))).toBe("SUBCATEGORY_ARCHIVED");
    expect(codeOf(() => validateExistingSubcategory(entity(11, 1), 2))).toBe("SUBCATEGORY_PARENT_MISMATCH");
  });
});

describe("criação", () => {
  it("aceita raiz e filha de raiz ativa", () => {
    expect(codeOf(() => validateCanCreateCategory({ name: "Casa" }))).toBeNull();
    expect(codeOf(() => validateCanCreateCategory({ name: "Luz", parentId: 1 }, entity(1, null)))).toBeNull();
  });

  it("recusa nome vazio e pai inexistente, filho ou arquivado", () => {
    const create = (parent: CategoryEntity | null) => () =>
      validateCanCreateCategory({ name: "Luz", parentId: 1 }, parent);

    expect(codeOf(() => validateCanCreateCategory({ name: "  " }))).toBe("EMPTY_NAME");
    expect(codeOf(create(null))).toBe("PARENT_NOT_FOUND");
    expect(codeOf(create(entity(11, 1)))).toBe("INVALID_HIERARCHY_LEVEL");
    expect(codeOf(create(entity(1, null, true)))).toBe("PARENT_ARCHIVED");
  });
});
