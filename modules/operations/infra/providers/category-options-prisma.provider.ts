import type {
  ICategoryOptionsProvider,
  ISubcategoryOptionsProvider,
} from "../../application/interfaces/operation-options-provider.interface"
import type { EntityOption } from "@/types/entity.types"
import type { SubcategoryOption } from "@/domain/categories/models/category.schema"

type CategoryOptionsQueries = {
  listActiveCategoryOptions(contextId: number): Promise<EntityOption[]>
  listActiveSubcategoryOptions(contextId: number): Promise<SubcategoryOption[]>
}

export class CategoryOptionsPrismaProvider
  implements ICategoryOptionsProvider, ISubcategoryOptionsProvider
{
  constructor(private readonly categoryQueries: CategoryOptionsQueries) {}

  async listCategoryOptions(spaceId?: number): Promise<EntityOption[]> {
    if (!spaceId || spaceId <= 0) return []
    return this.categoryQueries.listActiveCategoryOptions(spaceId)
  }

  async listSubcategoryOptions(
    spaceId?: number
  ): Promise<SubcategoryOption[]> {
    if (!spaceId || spaceId <= 0) return []
    return this.categoryQueries.listActiveSubcategoryOptions(spaceId)
  }
}

