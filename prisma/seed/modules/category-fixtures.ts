/** Fixtures dos specs de integração de categorias (DIR-TEST-003). */
import { createCategory } from "../factories/category.factory";
import { createUser } from "../factories/user.factory";
import { CATEGORY_FIXTURE_USERS as USERS, CATEGORY_FIXTURES as F } from "../presets/category-fixtures.preset";
import type { SeedModule } from "../types";

export const categoryFixturesModule: SeedModule = {
  name: "category-fixtures",
  // Também em `dev`: a integração usa o mesmo DATABASE_URL do desenvolvimento.
  profiles: ["test", "dev"],
  async run(ctx) {
    const { prisma } = ctx;
    const space = await createUser(prisma, ctx.passwordHash, USERS.owner);

    const root = await createCategory(prisma, space, F.root);
    await createCategory(prisma, space, { ...F.inherits, parentId: root.id });
    await createCategory(prisma, space, { ...F.own, parentId: root.id });
    await createCategory(prisma, space, { ...F.archivedSub, parentId: root.id, isArchived: true });

    const plainRoot = await createCategory(prisma, space, F.plainRoot);
    await createCategory(prisma, space, { ...F.plainSub, parentId: plainRoot.id });

    const archivedRoot = await createCategory(prisma, space, { ...F.archivedRoot, isArchived: true });
    await createCategory(prisma, space, { ...F.orphanSub, parentId: archivedRoot.id });

    const other = await createUser(prisma, ctx.passwordHash, USERS.other);
    const otherRoot = await createCategory(prisma, other, F.otherRoot);
    await createCategory(prisma, other, { ...F.otherSub, parentId: otherRoot.id });
  },
};
