import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, it } from "vitest";
import { prisma } from "@/lib/server/prisma";
import { CATEGORY_FIXTURE_USERS as USERS, CATEGORY_FIXTURES as F } from "@/prisma/seed/presets/category-fixtures.preset";
import { CategoryPrismaQueries } from "./category-prisma.queries";

describe("CategoryPrismaQueries - opções de categoria e subcategoria", () => {
  const queries = new CategoryPrismaQueries();
  let contextId: number;

  beforeAll(async () => {
    const member = await prisma.contextMember.findFirstOrThrow({
      where: { party: { auth: { email: USERS.owner.email } } },
    });
    contextId = member.contextId;
  });
  afterAll(() => prisma.$disconnect());

  it("categorias: só raízes ativas do contexto, por nome, com a própria aparência", async () => {
    const options = await queries.listActiveCategoryOptions(contextId);

    assert.deepEqual(
      options.map(({ name, icon, color }) => ({ name, icon, color })),
      [
        { name: F.root.name, ...F.root.appearance },
        { name: F.plainRoot.name, icon: null, color: null },
      ]
    );
  });

  it("subcategorias: só ativas sob raiz ativa, com o nome da raiz e a aparência herdada", async () => {
    const options = await queries.listActiveSubcategoryOptions(contextId);

    assert.deepEqual(
      options.map(({ name, parentName, icon, color }) => ({ name, parentName, icon, color })),
      [
        { name: F.inherits.name, parentName: F.root.name, ...F.root.appearance },
        { name: F.own.name, parentName: F.root.name, ...F.own.appearance },
        { name: F.plainSub.name, parentName: F.plainRoot.name, icon: null, color: null },
      ]
    );
  });

  it("contexto inválido não lê nada", async () => {
    assert.deepEqual(await queries.listActiveCategoryOptions(0), []);
    assert.deepEqual(await queries.listActiveSubcategoryOptions(-1), []);
  });
});
