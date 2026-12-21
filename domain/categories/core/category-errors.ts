import { DomainError } from "@/lib/domain-error";

export class CategoryDomainError extends DomainError {
  constructor(
    message: string,
    public readonly code: string
  ) {
    super(message);
  }
}

export class ParentCategoryArchivedError extends CategoryDomainError {
  constructor(message: string) {
    super(message, "PARENT_ARCHIVED");
  }
}

export class InvalidHierarchyLevelError extends CategoryDomainError {
  constructor(message: string) {
    super(message, "INVALID_HIERARCHY_LEVEL");
  }
}
