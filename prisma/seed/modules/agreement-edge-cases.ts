/** Estados das telas de ajuste de recorrência que o cenário da Ana não cobre. */
import { CycleFrequency } from "../../generated/prisma/enums";
import { createAccrual, createAgreement, createSettlement } from "../factories/agreement.factory";
import { createCategory } from "../factories/category.factory";
import { createUser } from "../factories/user.factory";
import { createWallet } from "../factories/wallet.factory";
import { AGREEMENT_EDGE_CASE_USER as USER, AGREEMENT_EDGE_CASES as CASES, RECURRENCE_EMPTY_USER } from "../presets/agreement-fixtures.preset";
import type { SeedModule } from "../types";

export const agreementEdgeCasesModule: SeedModule = {
  name: "agreement-edge-cases",
  profiles: ["dev"],
  async run(ctx) {
    const { prisma } = ctx;
    const space = await createUser(prisma, ctx.passwordHash, USER);
    const root = await createCategory(prisma, space, { name: CASES.category.root });
    const category = await createCategory(prisma, space, { name: CASES.category.leaf, parentId: root.id });

    const { weekly, archived, scheduled } = CASES;
    await createAgreement(prisma, space, {
      name: weekly.name,
      categoryId: category.id,
      startsAt: weekly.startsAt,
      amount: weekly.amount,
      rules: [{ effectiveFrom: weekly.startsAt, frequency: CycleFrequency.WEEKLY, dueDay: weekly.weekday }],
    });
    await createAgreement(prisma, space, {
      name: archived.name,
      categoryId: category.id,
      startsAt: archived.startsAt,
      amount: archived.amount,
      isArchived: true,
      rules: [{ effectiveFrom: archived.startsAt, dueDay: archived.dueDay }],
    });
    await createAgreement(prisma, space, {
      name: scheduled.name,
      categoryId: category.id,
      startsAt: scheduled.amounts[0].effectiveAt,
      amountEntries: [...scheduled.amounts],
      rules: [...scheduled.rules],
    });

    const { cycles, ended, filler } = CASES;
    const wallet = await createWallet(prisma, space, { name: "Conta corrente" });
    const pending = await createAgreement(prisma, space, {
      name: cycles.name,
      categoryId: category.id,
      startsAt: cycles.startsAt,
      amount: cycles.amount,
      rules: [{ effectiveFrom: cycles.startsAt, dueDay: cycles.dueDay }],
    });
    const payments = [
      { month: "01", paid: cycles.amount },
      { month: "02", paid: cycles.partial },
      { month: "03", paid: 0 },
    ];
    for (const { month, paid } of payments) {
      const dueDate = `2026-${month}-${cycles.dueDay}T12:00:00Z`;
      await createAccrual(prisma, {
        commitmentBalanceId: pending.id,
        categoryBalanceId: category.id,
        description: "Provisão do condomínio",
        amount: cycles.amount,
        dueDate,
      });
      if (!paid) continue;
      await createSettlement(prisma, {
        walletBalanceId: wallet.id,
        commitmentBalanceId: pending.id,
        description: "Pagamento do condomínio",
        amount: paid,
        dueDate,
      });
    }

    await createAgreement(prisma, space, {
      name: ended.name,
      categoryId: category.id,
      startsAt: ended.startsAt,
      endsAt: ended.endsAt,
      amount: ended.amount,
      rules: [{ effectiveFrom: ended.startsAt, dueDay: ended.dueDay }],
    });
    for (let index = 1; index <= filler.count; index += 1) {
      await createAgreement(prisma, space, {
        name: `${filler.prefix} ${String(index).padStart(2, "0")}`,
        categoryId: category.id,
        startsAt: filler.startsAt,
        amount: filler.amount,
        rules: [{ effectiveFrom: filler.startsAt, dueDay: index }],
      });
    }

    await createUser(prisma, ctx.passwordHash, RECURRENCE_EMPTY_USER);
  },
};
