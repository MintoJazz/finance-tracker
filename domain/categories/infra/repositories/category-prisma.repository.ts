import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import { CategoryDomainError } from "../../core/category-errors";
import {
  validateCanCreateCategory,
  validateExistingCategory,
  validateExistingSubcategory,
} from "../../core/category-rules";
import type { CategoryClassificationValues } from "../../models/category-classification.schema";
import type { CategoryEntity } from "../../models/category.schema";

export interface NewCategory {
  name: string;
  parentId?: number | null;
  icon?: string | null;
  color?: string | null;
}

export class CategoryPrismaRepository {
  constructor(private readonly db: DbClient = prisma) {}

  findByIdAndContextId = async (id: number, contextId: number): Promise<CategoryEntity | null> => {
    const balance = await this.db.balance.findFirst({
      where: { id, contextId, balanceType: "CATEGORY" },
      select: { id: true, name: true, contextId: true, parentId: true, removedAt: true },
    });

    return balance && { ...balance, isArchived: balance.removedAt !== null };
  };

  /** Nome aparado; sem ícone nem cor, a categoria fica sem aparência própria. */
  create = async (contextId: number, data: NewCategory): Promise<{ id: number }> => {
    const parent = data.parentId ? await this.findByIdAndContextId(data.parentId, contextId) : null;
    validateCanCreateCategory(data, parent);

    const hasAppearance = Boolean(data.icon || data.color);

    return this.db.balance.create({
      data: {
        contextId,
        name: data.name.trim(),
        balanceType: "CATEGORY",
        parentId: data.parentId ?? null,
        appearance: hasAppearance
          ? { create: { icon: data.icon ?? null, color: data.color ?? null } }
          : undefined,
      },
      select: { id: true },
    });
  };

  /**
   * Resolve a classificação (categoria + subcategoria), criando as entidades novas ou
   * validando as existentes. Retorna o id da subcategoria, o único vínculo real
   * (`Balance.parentId`). Deve rodar na mesma transação da escrita de quem classifica.
   */
  resolveSubcategoryId = async (
    contextId: number,
    data: CategoryClassificationValues
  ): Promise<number> => {
    const categoryId = await this.resolveCategory(contextId, data);
    return this.resolveSubcategory(contextId, data, categoryId);
  };

  private resolveCategory = async (
    contextId: number,
    data: CategoryClassificationValues
  ): Promise<number | null> => {
    if (data.newCategory) {
      const { name, color, icon } = data.newCategory;
      return (await this.create(contextId, { name, color, icon, parentId: null })).id;
    }

    if (data.categoryId != null) {
      const category = await this.findByIdAndContextId(data.categoryId, contextId);
      return validateExistingCategory(category).id;
    }

    return null;
  };

  private resolveSubcategory = async (
    contextId: number,
    data: CategoryClassificationValues,
    categoryId: number | null
  ): Promise<number> => {
    if (data.newSubcategory) {
      if (categoryId == null) {
        throw new CategoryDomainError("Informe a categoria da nova subcategoria.", "CATEGORY_REQUIRED");
      }
      const { name, color, icon } = data.newSubcategory;
      return (await this.create(contextId, { name, color, icon, parentId: categoryId })).id;
    }

    if (data.subcategoryId != null) {
      const subcategory = await this.findByIdAndContextId(data.subcategoryId, contextId);
      return validateExistingSubcategory(subcategory, categoryId).id;
    }

    throw new CategoryDomainError("Selecione ou crie uma subcategoria.", "SUBCATEGORY_REQUIRED");
  };
}
