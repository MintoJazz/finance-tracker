/** Estados das telas de ajuste de recorrência que o cenário da Ana não cobre. */
import { CycleFrequency } from "../../generated/prisma/enums";
import { createAgreement } from "../factories/agreement.factory";
import { createCategory } from "../factories/category.factory";
import { createUser } from "../factories/user.factory";
import { AGREEMENT_EDGE_CASE_USER as USER, AGREEMENT_EDGE_CASES as CASES } from "../presets/agreement-fixtures.preset";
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
  },
};
