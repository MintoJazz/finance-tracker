/** Categoria e árvore de exatamente 2 níveis (categoria pai -> subcategorias folha). */
import { BalanceType } from "../../generated/prisma/enums";
import type { CategoryGroup } from "../presets/categories.preset";
import type { SeedPrisma } from "../types";
import type { Appearance, ContextScope } from "./types";

/** Data de arquivamento das categorias arquivadas: depois do histórico semeado nelas. */
const ARCHIVED_AT = "2026-08-31T23:59:59Z";

export interface CategoryInput {
  name: string;
  parentId?: number | null;
  isArchived?: boolean;
  appearance?: Appearance;
}

export function buildCategory(scope: ContextScope, input: CategoryInput) {
  return {
    contextId: scope.contextId,
    name: input.name,
    balanceType: BalanceType.CATEGORY,
    parentId: input.parentId ?? null,
    removedAt: input.isArchived ? new Date(ARCHIVED_AT) : null,
    appearance: input.appearance
      ? {
          create: {
            icon: input.appearance.icon ?? null,
            color: input.appearance.color ?? null,
          },
        }
      : undefined,
  };
}

export function createCategory(prisma: SeedPrisma, scope: ContextScope, input: CategoryInput) {
  return prisma.balance.create({
    data: buildCategory(scope, input),
    include: { appearance: true },
  });
}

export type Category = Awaited<ReturnType<typeof createCategory>>;

export interface CategoryTree<TSubKey extends string = string> {
  /** Categorias pai, pelo nome. */
  roots: Record<string, Category>;
  /** Subcategorias, pela chave do preset. Lançamentos apontam só para elas. */
  sub: Record<TSubKey, Category>;
}

export async function createCategoryTree<TSubKey extends string>(
  prisma: SeedPrisma,
  scope: ContextScope,
  groups: readonly CategoryGroup<TSubKey>[]
): Promise<CategoryTree<TSubKey>> {
  const roots: Record<string, Category> = {};
  const sub = {} as Record<TSubKey, Category>;

  for (const group of groups) {
    const root = await createCategory(prisma, scope, {
      name: group.name,
      appearance: group.appearance,
    });
    roots[group.name] = root;

    for (const item of group.subcategories) {
      sub[item.key] = await createCategory(prisma, scope, {
        name: item.name,
        parentId: root.id,
        isArchived: item.isArchived,
        appearance: item.appearance ?? group.appearance,
      });
    }
  }

  return { roots, sub };
}
