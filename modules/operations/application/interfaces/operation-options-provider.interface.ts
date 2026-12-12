import type { EntityOption } from "@/types/entity.types"
import type { SubcategoryOption } from "@/modules/categories/models/category.schema"
import type { CustodyOption } from "../../models/operation-options.schema"

export interface ICustodyOptionsProvider {
  listCustodyOptions(spaceId?: number): Promise<CustodyOption[]>
}

export interface ICategoryOptionsProvider {
  listCategoryOptions(spaceId?: number): Promise<EntityOption[]>
}

export interface ISubcategoryOptionsProvider {
  listSubcategoryOptions(spaceId?: number): Promise<SubcategoryOption[]>
}

