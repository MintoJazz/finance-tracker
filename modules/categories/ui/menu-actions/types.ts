import type { Action } from "@/types/actions.types";
import type { CategorySummary } from "@/modules/categories/models/category.schema";

export interface CategoryActionContext {
  onAddSubcategory?: (category: CategorySummary) => void;
  onEdit?: (category: CategorySummary) => void;
  onArchive?: (category: CategorySummary) => void;
}

export type CategoryItemActionContext = {
  item: CategorySummary;
} & CategoryActionContext;

export type CategoryItemAction = Action<CategoryItemActionContext>;
