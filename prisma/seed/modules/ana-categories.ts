import { createCategoryTree } from "../factories/category.factory";
import { ANA_CATEGORIES, ANA_USER } from "../keys";
import { ANA_CATEGORY_TREE } from "../presets/categories.preset";
import type { SeedModule } from "../types";

export const anaCategoriesModule: SeedModule = {
  name: "ana-categories",
  profiles: ["dev", "demo"],
  dependsOn: ["ana-user"],
  async run(ctx) {
    const { prisma } = ctx;
    const space = ctx.get(ANA_USER);

    // =========================================================================
    // 2. ÁRVORE DE CATEGORIAS (2 Níveis: Categoria Pai -> Subcategoria Folha)
    // Regra: Apenas 1 nível de subcategorias; TODAS as Entries e Agreements apontam para `sub.*`.
    // =========================================================================
    const categories = await createCategoryTree(prisma, space, ANA_CATEGORY_TREE);

    ctx.set(ANA_CATEGORIES, categories);
  },
};
