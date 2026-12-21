import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, it } from "vitest";
import { prisma } from "@/lib/server/prisma";
import type { Prisma } from "@/prisma/generated/prisma/client";
import { CATEGORY_FIXTURE_USERS as USERS, CATEGORY_FIXTURES as F } from "@/prisma/seed/presets/category-fixtures.preset";
import { CategoryDomainError } from "../../core/category-errors";
import { CategoryPrismaRepository } from "./category-prisma.repository";

let contextId: number;

beforeAll(async () => {
  const member = await prisma.contextMember.findFirstOrThrow({
    where: { party: { auth: { email: USERS.owner.email } } },
  });
  contextId = member.contextId;
});
afterAll(() => prisma.$disconnect());

/** Roda o trabalho numa transação que sempre é desfeita: o banco é o de desenvolvimento. */
async function rolledBack(work: (tx: Prisma.TransactionClient) => Promise<void>) {
  const rollback = new Error("rollback");
  await assert.rejects(
    prisma.$transaction(async (tx) => {
      await work(tx);
      throw rollback;
    }),
    rollback
  );
}

const byName = (tx: Prisma.TransactionClient, name: string) =>
  tx.balance.findFirstOrThrow({ where: { name }, include: { appearance: true } });

const hasCode = (code: string) => (err: unknown) => {
  assert.ok(err instanceof CategoryDomainError);
  assert.equal(err.code, code);
  return true;
};

describe("criar categoria e subcategoria", () => {
  it("cria a raiz e a filha no contexto, com nome aparado e aparência", async () => {
    await rolledBack(async (tx) => {
      const repo = new CategoryPrismaRepository(tx);
      const root = await repo.create(contextId, { name: "  Nova raiz  ", icon: "car", color: "#10B981" });
      const sub = await repo.create(contextId, { name: "Nova filha", parentId: root.id });

      const savedRoot = await byName(tx, "Nova raiz");
      const savedSub = await byName(tx, "Nova filha");
      assert.equal(savedRoot.balanceType, "CATEGORY");
      assert.equal(savedRoot.contextId, contextId);
      assert.equal(savedRoot.parentId, null);
      assert.deepEqual([savedRoot.appearance?.icon, savedRoot.appearance?.color], ["car", "#10B981"]);
      assert.equal(savedSub.id, sub.id);
      assert.equal(savedSub.parentId, root.id);
      assert.equal(savedSub.appearance, null);
    });
  });

  it("recusa nome vazio, pai de outro contexto, pai que é filha e pai arquivado", async () => {
    await rolledBack(async (tx) => {
      const repo = new CategoryPrismaRepository(tx);
      const create = (name: string, parentId?: number) => repo.create(contextId, { name, parentId });

      await assert.rejects(create("   "), hasCode("EMPTY_NAME"));
      await assert.rejects(create("x", (await byName(tx, F.otherRoot.name)).id), hasCode("PARENT_NOT_FOUND"));
      await assert.rejects(create("x", (await byName(tx, F.inherits.name)).id), hasCode("INVALID_HIERARCHY_LEVEL"));
      await assert.rejects(create("x", (await byName(tx, F.archivedRoot.name)).id), hasCode("PARENT_ARCHIVED"));
    });
  });
});

describe("classificação no banco", () => {
  it("cria categoria e subcategoria novas na transação de quem chama", async () => {
    await rolledBack(async (tx) => {
      const id = await new CategoryPrismaRepository(tx).resolveSubcategoryId(contextId, {
        newCategory: { name: "Classificação nova", color: "#06B6D4", icon: "Tag" },
        newSubcategory: { name: "Classificação nova, filha", color: "#06B6D4", icon: "Tag" },
      });

      const sub = await byName(tx, "Classificação nova, filha");
      assert.equal(sub.id, id);
      assert.equal(sub.parentId, (await byName(tx, "Classificação nova")).id);
    });
  });

  it("valida as existentes e não aceita as de outro contexto", async () => {
    await rolledBack(async (tx) => {
      const repo = new CategoryPrismaRepository(tx);
      const root = await byName(tx, F.root.name);
      const sub = await byName(tx, F.inherits.name);
      const foreign = await byName(tx, F.otherSub.name);

      assert.equal(await repo.resolveSubcategoryId(contextId, { categoryId: root.id, subcategoryId: sub.id }), sub.id);
      await assert.rejects(
        repo.resolveSubcategoryId(contextId, { subcategoryId: foreign.id }),
        hasCode("SUBCATEGORY_NOT_FOUND")
      );
      await assert.rejects(
        repo.resolveSubcategoryId(contextId, { subcategoryId: (await byName(tx, F.archivedSub.name)).id }),
        hasCode("SUBCATEGORY_ARCHIVED")
      );
    });
  });

  const draft = (name: string) => ({ name, color: "#06B6D4", icon: "Tag" });

  it("só a subcategoria nova: cria sob a categoria existente", async () => {
    await rolledBack(async (tx) => {
      const repo = new CategoryPrismaRepository(tx);
      const root = await byName(tx, F.root.name);
      const id = await repo.resolveSubcategoryId(contextId, {
        categoryId: root.id,
        newSubcategory: draft("Só a filha"),
      });
      const sub = await byName(tx, "Só a filha");
      assert.deepEqual([sub.id, sub.parentId], [id, root.id]);
    });
  });

  it("recusa categoria inválida, pai trocado e classificação incompleta", async () => {
    await rolledBack(async (tx) => {
      const repo = new CategoryPrismaRepository(tx);
      const id = async (name: string) => (await byName(tx, name)).id;
      const resolve = async (data: Parameters<typeof repo.resolveSubcategoryId>[1], code: string) =>
        assert.rejects(repo.resolveSubcategoryId(contextId, data), hasCode(code));

      await resolve({ categoryId: await id(F.archivedRoot.name) }, "CATEGORY_ARCHIVED");
      await resolve({ categoryId: await id(F.inherits.name) }, "CATEGORY_IS_SUBCATEGORY");
      await resolve(
        { categoryId: await id(F.plainRoot.name), subcategoryId: await id(F.inherits.name) },
        "SUBCATEGORY_PARENT_MISMATCH"
      );
      await resolve({ subcategoryId: await id(F.root.name) }, "SUBCATEGORY_IS_ROOT");
      await resolve({ newSubcategory: draft("Sem pai") }, "CATEGORY_REQUIRED");
      await resolve({}, "SUBCATEGORY_REQUIRED");
    });
  });
});
