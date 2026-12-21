/** Fixtures dos specs de integração de parcelamentos (DIR-TEST-003). */
import { createCategory } from "../factories/category.factory";
import { createCreditCard } from "../factories/credit-card.factory";
import { createInstallment } from "../factories/installment.factory";
import { createUser } from "../factories/user.factory";
import { createWallet } from "../factories/wallet.factory";
import { INSTALLMENT_FIXTURE_USERS as USERS, INSTALLMENT_FIXTURES as F } from "../presets/installment-fixtures.preset";
import type { SeedModule } from "../types";

export const installmentFixturesModule: SeedModule = {
  name: "installment-fixtures",
  // Também em `dev`: a integração usa o mesmo DATABASE_URL do desenvolvimento.
  profiles: ["test", "dev"],
  async run(ctx) {
    const { prisma } = ctx;
    const space = await createUser(prisma, ctx.passwordHash, USERS.owner);
    const root = await createCategory(prisma, space, { name: F.category.root });
    const category = await createCategory(prisma, space, { name: F.category.leaf, parentId: root.id });
    const wallet = await createWallet(prisma, space, { name: F.wallet });
    const card = await createCreditCard(prisma, space, { ...F.card, limit: 1_000_000 });
    const newCard = await createCreditCard(prisma, space, { ...F.newCard, limit: 1_000_000 });

    const base = (fixture: { name: string; amounts: readonly number[]; firstDueDate: string }) => ({
      name: fixture.name,
      amounts: [...fixture.amounts],
      firstDueDate: fixture.firstDueDate,
      categoryId: category.id,
    });

    await createInstallment(prisma, space, { ...base(F.invoice), cardId: card.id });
    await createInstallment(prisma, space, { ...base(F.partial), settlementWalletId: wallet.id, paidIndices: [0] });
    await createInstallment(prisma, space, base(F.overdue));
    await createInstallment(prisma, space, { ...base(F.paid), settlementWalletId: wallet.id, paidIndices: [0, 1, 2] });
    await createInstallment(prisma, space, {
      ...base(F.cardChanged),
      cardId: card.id,
      cardChange: { fromIndex: 1, cardId: newCard.id },
    });
    await createInstallment(prisma, space, { ...base(F.archived), isArchived: true });

    const other = await createUser(prisma, ctx.passwordHash, USERS.other);
    const otherRoot = await createCategory(prisma, other, { name: F.category.root });
    const otherCategory = await createCategory(prisma, other, { name: F.category.leaf, parentId: otherRoot.id });
    await createInstallment(prisma, other, { ...base(F.otherContext), categoryId: otherCategory.id });
  },
};
