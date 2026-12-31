/** Fixtures dos specs de integração do cartão (DIR-TEST-003). */
import { MovementDirection } from "../../generated/prisma/enums";
import { createSettlement } from "../factories/agreement.factory";
import { createCategory } from "../factories/category.factory";
import { createCreditCard } from "../factories/credit-card.factory";
import { createDirectEntry, reverseEntry } from "../factories/entry.factory";
import { createUser } from "../factories/user.factory";
import { createWallet } from "../factories/wallet.factory";
import { CARD_FIXTURE_USERS as USERS, CARD_FIXTURES as F } from "../presets/card-fixtures.preset";
import type { SeedModule } from "../types";

export const cardFixturesModule: SeedModule = {
  name: "card-fixtures",
  // Também em `dev`: a integração usa o mesmo DATABASE_URL do desenvolvimento.
  profiles: ["test", "dev"],
  async run(ctx) {
    const { prisma } = ctx;
    const space = await createUser(prisma, ctx.passwordHash, USERS.owner);
    const root = await createCategory(prisma, space, { name: F.category.root });
    const category = await createCategory(prisma, space, { name: F.category.leaf, parentId: root.id });
    const wallet = await createWallet(prisma, space, { name: F.wallet });

    const card = (
      input: { name: string; limit: number },
      extra: Partial<Parameters<typeof createCreditCard>[2]> = {}
    ) =>
      createCreditCard(prisma, space, {
        name: input.name,
        limit: input.limit,
        closingDay: 20,
        dueDay: 28,
        startsAt: F.startsAt,
        ...extra,
      });

    const purchase = (cardId: number, amount: number, day = "2026-03-05") =>
      createDirectEntry(prisma, {
        balanceId: cardId,
        counterpartBalanceId: category.id,
        description: "Fixture: compra no cartão",
        amount,
        direction: MovementDirection.DEBIT,
        date: `${day}T12:00:00Z`,
      });

    const s = F.scheduled;
    const scheduled = await card(s, {
      closingDay: s.closingDay,
      dueDay: s.dueDay,
      extraRules: [s.futureRule],
      limitEntries: [
        { amount: s.limit, effectiveAt: "2026-01-01" },
        { amount: s.futureDelta, effectiveAt: s.futureDay },
      ],
    });
    await purchase(scheduled.id, s.purchase.amount, s.purchase.date);

    const credit = await card(F.credit);
    await purchase(credit.id, F.credit.purchase);
    await createSettlement(prisma, {
      walletBalanceId: wallet.id,
      commitmentBalanceId: credit.id,
      description: "Fixture: pagamento acima da fatura",
      amount: F.credit.payment,
      dueDate: "2026-03-28T12:00:00Z",
    });

    const overLimit = await card(F.overLimit);
    await purchase(overLimit.id, F.overLimit.purchase);

    await card(F.idle);

    const reversedOnly = await card(F.reversedOnly);
    const mistaken = await purchase(reversedOnly.id, F.reversedOnly.amount, F.reversedOnly.date);
    await reverseEntry(prisma, {
      originalEntryId: mistaken.id,
      balanceId: reversedOnly.id,
      counterpartBalanceId: category.id,
      description: "Fixture: estorno da compra",
      amount: F.reversedOnly.amount,
      originalDirection: MovementDirection.DEBIT,
      date: `${F.reversedOnly.date}T12:00:00Z`,
    });

    // O arquivamento vem depois do histórico (DIR-DB-011).
    const archived = await card(F.archived);
    await purchase(archived.id, F.archived.purchase);
    await prisma.balance.update({ where: { id: archived.id }, data: { removedAt: new Date() } });

    const other = await createUser(prisma, ctx.passwordHash, USERS.other);
    await createCreditCard(prisma, other, {
      name: F.otherContext.name,
      limit: F.otherContext.limit,
      closingDay: 20,
      dueDay: 28,
      startsAt: F.startsAt,
    });
  },
};
