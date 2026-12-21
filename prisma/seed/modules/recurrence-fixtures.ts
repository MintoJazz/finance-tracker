/** Fixtures dos specs de integração das consultas de recorrência (DIR-TEST-003). */
import { BalanceType, CycleFrequency, EntryType, MovementDirection } from "../../generated/prisma/enums";
import { createAccrual, createAgreement, createSettlement, type AgreementInput } from "../factories/agreement.factory";
import { createCategory } from "../factories/category.factory";
import { createDirectEntry, reverseEntry } from "../factories/entry.factory";
import { createUser } from "../factories/user.factory";
import { createWallet } from "../factories/wallet.factory";
import { RECURRENCE_FIXTURE_USERS as USERS, RECURRENCE_FIXTURES as F } from "../presets/recurrence-fixtures.preset";
import type { SeedModule } from "../types";

const noon = (day: string) => `${day}T12:00:00Z`;

export const recurrenceFixturesModule: SeedModule = {
  name: "recurrence-fixtures",
  // Também em `dev`: a integração usa o mesmo DATABASE_URL do desenvolvimento.
  profiles: ["test", "dev"],
  async run(ctx) {
    const { prisma } = ctx;
    const space = await createUser(prisma, ctx.passwordHash, USERS.owner);
    const root = await createCategory(prisma, space, { name: F.category.root });
    const category = await createCategory(prisma, space, { name: F.category.leaf, parentId: root.id });
    const wallet = await createWallet(prisma, space, { name: "Fixture carteira de recorrências" });

    const recurrence = (name: string, amount: number, extra: Partial<AgreementInput> = {}) =>
      createAgreement(prisma, space, {
        name,
        categoryId: category.id,
        amount,
        startsAt: "2026-01-01",
        rules: [{ effectiveFrom: extra.startsAt ?? "2026-01-01", dueDay: 10 }],
        ...extra,
      });

    const accrue = (commitmentBalanceId: number, amount: number, day: string) =>
      createAccrual(prisma, {
        commitmentBalanceId,
        categoryBalanceId: category.id,
        description: "Fixture: provisão",
        amount,
        dueDate: noon(day),
      });

    await recurrence(F.active.name, F.active.amount);

    const overdue = await recurrence(F.overdue.name, F.overdue.amount);
    await accrue(overdue.id, F.overdue.amount, F.overdue.date);

    const paid = await recurrence(F.paid.name, F.paid.amount);
    await accrue(paid.id, F.paid.amount, F.paid.date);
    await createSettlement(prisma, {
      walletBalanceId: wallet.id,
      commitmentBalanceId: paid.id,
      description: "Fixture: pagamento",
      amount: F.paid.amount,
      dueDate: noon(F.paid.date),
    });

    const reversed = await recurrence(F.reversed.name, F.reversed.amount);
    const mistaken = await accrue(reversed.id, F.reversed.amount, F.reversed.date);
    await reverseEntry(prisma, {
      originalEntryId: mistaken.id,
      balanceId: reversed.id,
      counterpartBalanceId: category.id,
      description: "Fixture: estorno da provisão",
      amount: F.reversed.amount,
      originalDirection: MovementDirection.DEBIT,
      date: noon(F.reversed.date),
    });

    const receivable = await recurrence(F.receivable.name, F.receivable.amount, {
      balanceType: BalanceType.RECEIVABLE,
    });
    await createDirectEntry(prisma, {
      balanceId: receivable.id,
      counterpartBalanceId: category.id,
      description: "Fixture: provisão a receber",
      amount: F.receivable.amount,
      direction: MovementDirection.CREDIT,
      type: EntryType.ACCRUAL,
      date: noon(F.receivable.date),
    });

    await recurrence(F.inactive.name, F.inactive.amount, { isActive: false });
    await recurrence(F.future.name, F.future.amount, { startsAt: F.future.startsAt });
    await recurrence(F.weekly.name, F.weekly.amount, {
      rules: [{ effectiveFrom: "2026-01-01", frequency: CycleFrequency.WEEKLY, dueDay: F.weekly.weekday }],
    });
    await recurrence(F.yearly.name, F.yearly.amount, {
      rules: [
        { effectiveFrom: "2026-01-01", frequency: CycleFrequency.YEARLY, dueDay: F.yearly.dueDay, dueMonth: F.yearly.dueMonth },
      ],
    });
    await recurrence(F.once.name, F.once.amount, {
      startsAt: F.once.date,
      endsAt: F.once.date,
      rules: [{ effectiveFrom: F.once.date, frequency: CycleFrequency.ONCE, dueDay: 15 }],
    });
    await recurrence(F.ended.name, F.ended.amount, { endsAt: F.ended.endsAt });
    await recurrence(F.archived.name, F.archived.amount, { isArchived: true });

    const other = await createUser(prisma, ctx.passwordHash, USERS.other);
    const otherRoot = await createCategory(prisma, other, { name: F.category.root });
    const otherCategory = await createCategory(prisma, other, { name: F.category.leaf, parentId: otherRoot.id });
    const foreign = await createAgreement(prisma, other, {
      name: F.otherContext.name,
      categoryId: otherCategory.id,
      amount: F.otherContext.amount,
      startsAt: "2026-01-01",
      rules: [{ effectiveFrom: "2026-01-01", dueDay: 10 }],
    });
    await createAccrual(prisma, {
      commitmentBalanceId: foreign.id,
      categoryBalanceId: otherCategory.id,
      description: "Fixture: provisão",
      amount: F.otherContext.amount,
      dueDate: noon(F.otherContext.date),
    });
  },
};
