/** Fixtures dos specs de integração do contrato (DIR-TEST-003). */
import { createAgreement } from "../factories/agreement.factory";
import { createCategory } from "../factories/category.factory";
import { createUser } from "../factories/user.factory";
import { AGREEMENT_FIXTURE_USERS as USERS, AGREEMENT_FIXTURES as F } from "../presets/agreement-fixtures.preset";
import type { SeedModule } from "../types";

export const agreementFixturesModule: SeedModule = {
  name: "agreement-fixtures",
  // Também em `dev`: a integração usa o mesmo DATABASE_URL do desenvolvimento.
  profiles: ["test", "dev"],
  async run(ctx) {
    const { prisma } = ctx;
    const space = await createUser(prisma, ctx.passwordHash, USERS.owner);
    const root = await createCategory(prisma, space, { name: F.category.root });
    const category = await createCategory(prisma, space, { name: F.category.leaf, parentId: root.id });

    await createAgreement(prisma, space, {
      name: F.scheduled.name,
      categoryId: category.id,
      startsAt: F.scheduled.startsAt,
      amountEntries: [...F.scheduled.amounts],
      rules: [...F.scheduled.rules],
    });

    await createAgreement(prisma, space, {
      name: F.archived.name,
      categoryId: category.id,
      startsAt: F.archived.startsAt,
      amount: F.archived.amount,
      isArchived: true,
      rules: [{ effectiveFrom: F.archived.startsAt, dueDay: F.archived.dueDay }],
    });

    const other = await createUser(prisma, ctx.passwordHash, USERS.other);
    const otherRoot = await createCategory(prisma, other, { name: F.category.root });
    const otherCategory = await createCategory(prisma, other, { name: F.category.leaf, parentId: otherRoot.id });
    await createAgreement(prisma, other, {
      name: F.otherContext.name,
      categoryId: otherCategory.id,
      startsAt: F.otherContext.startsAt,
      amount: F.otherContext.amount,
      rules: [{ effectiveFrom: F.otherContext.startsAt, dueDay: F.otherContext.dueDay }],
    });
  },
};
