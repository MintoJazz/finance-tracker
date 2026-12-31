/** Fixtures dos specs de integração das consultas de ciclo (DIR-TEST-003). */
import { BalanceType, CycleFrequency, MovementDirection } from "../../generated/prisma/enums";
import { createAccrual, createAgreement, createSettlement } from "../factories/agreement.factory";
import { createCategory } from "../factories/category.factory";
import { createCreditCard } from "../factories/credit-card.factory";
import { createDirectEntry, createTransfer, reverseEntry } from "../factories/entry.factory";
import { createUser } from "../factories/user.factory";
import { createWallet } from "../factories/wallet.factory";
import { CYCLE_FIXTURE_USERS as USERS, CYCLE_FIXTURES as F } from "../presets/cycle-fixtures.preset";
import type { SeedModule } from "../types";

export const cycleFixturesModule: SeedModule = {
  name: "cycle-fixtures",
  // Também em `dev`: a integração usa o mesmo DATABASE_URL do desenvolvimento.
  profiles: ["test", "dev"],
  async run(ctx) {
    const { prisma } = ctx;
    const space = await createUser(prisma, ctx.passwordHash, USERS.owner);
    const root = await createCategory(prisma, space, { name: F.category.root });
    const category = await createCategory(prisma, space, { name: F.category.leaf, parentId: root.id });
    const wallet = await createWallet(prisma, space, { name: F.wallet });

    const contract = (
      name: string,
      amount: number,
      rules: Parameters<typeof createAgreement>[2]["rules"],
      extra: { startsAt?: string; endsAt?: string } = {}
    ) =>
      createAgreement(prisma, space, {
        name,
        categoryId: category.id,
        amount,
        startsAt: extra.startsAt ?? "2026-01-01",
        endsAt: extra.endsAt,
        rules,
      });

    const monthly = await contract(F.monthly.name, F.monthly.amount, [
      { effectiveFrom: "2026-01-01", dueDay: 10 },
      { effectiveFrom: "2026-04-01", dueDay: 20 },
    ]);
    const once = await contract(
      F.once.name,
      F.once.amount,
      [{ effectiveFrom: F.once.date, frequency: CycleFrequency.ONCE, dueDay: 15 }],
      { startsAt: F.once.date, endsAt: F.once.date }
    );
    await contract(F.weekly.name, F.weekly.amount, [
      { effectiveFrom: "2026-01-01", frequency: CycleFrequency.WEEKLY, dueDay: 5 },
    ]);
    await contract(F.ended.name, F.ended.amount, [{ effectiveFrom: "2026-01-01", dueDay: 10 }], {
      endsAt: "2026-03-31",
    });
    await contract(F.empty.name, F.empty.amount, [{ effectiveFrom: "2026-01-01", dueDay: 10 }]);

    const card = await createCreditCard(prisma, space, {
      name: F.card.name,
      limit: F.card.limit,
      closingDay: 20,
      dueDay: 28,
      startsAt: "2026-01-01",
      initialExpenses: [
        {
          description: "Fixture: compra no cartão",
          amount: F.card.expense,
          date: "2026-03-05T12:00:00Z",
          categoryId: category.id,
        },
      ],
    });

    const accrue = (commitmentBalanceId: number, amount: number, day: string) =>
      createAccrual(prisma, {
        commitmentBalanceId,
        categoryBalanceId: category.id,
        description: "Fixture: provisão",
        amount,
        dueDate: `${day}T12:00:00Z`,
      });

    await accrue(monthly.id, F.monthly.amount, "2026-02-10");
    await createSettlement(prisma, {
      walletBalanceId: wallet.id,
      commitmentBalanceId: monthly.id,
      description: "Fixture: pagamento",
      amount: F.monthly.amount,
      dueDate: "2026-02-10T12:00:00Z",
    });

    const reversed = await accrue(monthly.id, F.monthly.amount, "2026-03-10");
    await reverseEntry(prisma, {
      originalEntryId: reversed.id,
      balanceId: monthly.id,
      counterpartBalanceId: category.id,
      description: "Fixture: estorno da provisão",
      amount: F.monthly.amount,
      originalDirection: MovementDirection.DEBIT,
      date: "2026-03-10T12:00:00Z",
    });

    await accrue(once.id, F.once.amount, F.once.date);
    await createTransfer(prisma, {
      fromBalanceId: card.id,
      toBalanceId: once.id,
      description: "Fixture: dívida transferida para o cartão",
      amount: F.once.amount,
      date: `${F.once.date}T12:00:00Z`,
    });

    const ledger = F.ledgerCard;
    const ledgerCard = await createCreditCard(prisma, space, {
      name: ledger.name,
      limit: ledger.limit,
      closingDay: 20,
      dueDay: 28,
      startsAt: "2026-01-01",
      initialExpenses: ledger.purchases.map(({ amount, date }) => ({
        description: "Fixture: compra no cartão do razão",
        amount,
        date: `${date}T12:00:00Z`,
        categoryId: category.id,
      })),
    });
    await createSettlement(prisma, {
      walletBalanceId: wallet.id,
      commitmentBalanceId: ledgerCard.id,
      description: "Fixture: pagamento parcial da fatura",
      amount: ledger.payment.amount,
      dueDate: `${ledger.payment.date}T12:00:00Z`,
    });
    const mistaken = await createDirectEntry(prisma, {
      balanceId: ledgerCard.id,
      counterpartBalanceId: category.id,
      description: "Fixture: compra estornada",
      amount: ledger.reversed.amount,
      direction: MovementDirection.DEBIT,
      date: `${ledger.reversed.date}T12:00:00Z`,
    });
    await reverseEntry(prisma, {
      originalEntryId: mistaken.id,
      balanceId: ledgerCard.id,
      counterpartBalanceId: category.id,
      description: "Fixture: estorno da compra",
      amount: ledger.reversed.amount,
      originalDirection: MovementDirection.DEBIT,
      date: `${ledger.reversed.reversalDate}T12:00:00Z`,
    });

    const other = await createUser(prisma, ctx.passwordHash, USERS.other);
    const otherRoot = await createCategory(prisma, other, { name: F.category.root });
    await createAgreement(prisma, other, {
      name: F.otherContext.name,
      balanceType: BalanceType.PAYABLE,
      categoryId: otherRoot.id,
      amount: F.otherContext.amount,
      startsAt: "2026-01-01",
      rules: [{ effectiveFrom: "2026-01-01", dueDay: 10 }],
    });
  },
};
