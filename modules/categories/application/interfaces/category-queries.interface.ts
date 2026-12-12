import type { EntityOption } from "@/types/entity.types";
import type { Page, PageRequest } from "@/types/pagination.types";
import type {
  CategoryDetails,
  CategorySummary,
  ArchivedCategoryGroup,
  SubcategoryOption,
} from "@/modules/categories/models/category.schema";

export interface ICategoryQueries {
  listRootCategories(
    contextId: number,
    pageRequest: PageRequest,
    filter?: { search?: string }
  ): Promise<Page<CategorySummary>>;

  listCategoryChildren(
    contextId: number,
    parentId: number
  ): Promise<CategorySummary[]>;

  /** Também devolve categoria arquivada, com `isArchived` (DIR-ARQ-010). */
  findCategoryById(
    contextId: number,
    categoryId: number
  ): Promise<CategoryDetails | null>;

  listArchivedCategories(
    contextId: number
  ): Promise<ArchivedCategoryGroup[]>;

  listActiveCategoryOptions(
    contextId: number
  ): Promise<EntityOption[]>;

  listActiveSubcategoryOptions(
    contextId: number
  ): Promise<SubcategoryOption[]>;
}

