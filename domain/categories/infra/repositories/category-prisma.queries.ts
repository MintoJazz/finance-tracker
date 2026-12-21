import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import type { EntityOption } from "@/types/entity.types";
import { toSubcategoryOption } from "../../core/subcategory-option";
import type { SubcategoryOption } from "../../models/category.schema";

export class CategoryPrismaQueries {
  constructor(private readonly db: DbClient = prisma) {}

  listActiveCategoryOptions = async (contextId: number): Promise<EntityOption[]> => {
    if (!contextId || contextId <= 0) return [];

    const raw = await this.db.balance.findMany({
      where: { contextId, balanceType: "CATEGORY", parentId: null, removedAt: null },
      select: { id: true, name: true, appearance: { select: { icon: true, color: true } } },
      orderBy: { name: "asc" },
    });

    return raw.map(({ id, name, appearance }) => ({
      id,
      name,
      icon: appearance?.icon ?? null,
      color: appearance?.color ?? null,
    }));
  };

  listActiveSubcategoryOptions = async (contextId: number): Promise<SubcategoryOption[]> => {
    if (!contextId || contextId <= 0) return [];

    const appearance = { select: { icon: true, color: true } };
    const raw = await this.db.balance.findMany({
      where: {
        contextId,
        balanceType: "CATEGORY",
        parentId: { not: null },
        removedAt: null,
        parent: { removedAt: null },
      },
      select: {
        id: true,
        name: true,
        parentId: true,
        appearance,
        parent: { select: { name: true, appearance } },
      },
      orderBy: [{ parent: { name: "asc" } }, { name: "asc" }],
    });

    return raw.map((sub) => toSubcategoryOption({ ...sub, parentId: sub.parentId! }));
  };
}
