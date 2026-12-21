import { describe, expect, it } from "vitest";
import { DomainError } from "@/lib/domain-error";
import { CategoryDomainError, InvalidHierarchyLevelError, ParentCategoryArchivedError } from "./category-errors";

describe("erros de categoria", () => {
  it("são DomainError, com o código de cada violação", () => {
    const errors = [
      new CategoryDomainError("x", "EMPTY_NAME"),
      new ParentCategoryArchivedError("x"),
      new InvalidHierarchyLevelError("x"),
    ];

    expect(errors.every((e) => e instanceof DomainError && e instanceof CategoryDomainError)).toBe(true);
    expect(errors.map((e) => e.code)).toEqual(["EMPTY_NAME", "PARENT_ARCHIVED", "INVALID_HIERARCHY_LEVEL"]);
  });
});
