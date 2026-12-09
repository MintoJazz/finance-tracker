import type { Action } from "@/types/actions.types";
import type { CategoryItem } from "@/modules/categories/models/category.schema";

export interface CategoryActionContext {
  onAddSubcategory?: (category: CategoryItem) => void;
  onEdit?: (category: CategoryItem) => void;
  onArchive?: (category: CategoryItem) => void;
}

export type CategoryItemActionContext = {
  item: CategoryItem;
} & CategoryActionContext;

export type CategoryItemAction = Action<CategoryItemActionContext>;
