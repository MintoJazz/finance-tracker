import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { prisma } from "@/lib/server/prisma";
import { CategoryPrismaQueries } from "./category-prisma.queries";

describe("CategoryPrismaQueries - leitura por ID (DIR-ARQ-010)", () => {
  const queries = new CategoryPrismaQueries();
  after(() => prisma.$disconnect());

  it("devolve a subcategoria arquivada, marcada como arquivada e com a categoria raiz", async () => {
    const archived = await prisma.balance.findFirst({
      where: { balanceType: "CATEGORY", removedAt: { not: null }, parentId: { not: null } },
      include: { parent: true },
    });
    assert.ok(archived, "o seed precisa ter uma subcategoria arquivada");

    const found = await queries.findCategoryById(archived.contextId, archived.id);

    assert.equal(found?.id, archived.id);
    assert.equal(found?.isArchived, true);
    assert.equal(found?.parentName, archived.parent?.name);
  });

  it("não devolve categoria de outro contexto", async () => {
    const category = await prisma.balance.findFirst({ where: { balanceType: "CATEGORY" } });
    assert.ok(category, "o seed precisa ter uma categoria");

    assert.equal(await queries.findCategoryById(-1, category.id), null);
  });
});
