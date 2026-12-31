/** Estados das telas de extrato que o cenário da Ana não cobre: paginação, texto longo e vazio. */
import { MovementDirection } from "../../generated/prisma/enums";
import { createCreditCard } from "../factories/credit-card.factory";
import { createDirectEntry } from "../factories/entry.factory";
import { createUser } from "../factories/user.factory";
import { createWallet } from "../factories/wallet.factory";
import { STATEMENT_EDGE_CASE_USER, STATEMENT_EDGE_CASES as CASES } from "../presets/statement-fixtures.preset";
import type { SeedModule } from "../types";
import { at } from "../utils/timeline";

export const statementEdgeCasesModule: SeedModule = {
  name: "statement-edge-cases",
  profiles: ["dev"],
  async run(ctx) {
    const { prisma, timeline } = ctx;
    const space = await createUser(prisma, ctx.passwordHash, STATEMENT_EDGE_CASE_USER);
    const wallet = await createWallet(prisma, space, { name: CASES.busyWallet });
    for (let index = 1; index <= CASES.entryCount; index++) {
      await createDirectEntry(prisma, {
        balanceId: wallet.id,
        description: index === CASES.entryCount ? CASES.longDescription : `Lançamento ${index}`,
        amount: index * 1000,
        direction: index % 2 === 0 ? MovementDirection.DEBIT : MovementDirection.CREDIT,
        type: "ADJUSTMENT",
        // Um por dia, o último hoje: sempre atravessa a virada do mês.
        date: at(timeline.day(index - CASES.entryCount)),
      });
    }
    await createCreditCard(prisma, space, {
      name: CASES.emptyCard,
      limit: 100000,
      closingDay: 20,
      dueDay: 28,
      startsAt: timeline.inMonth(-3, 1),
    });
  },
};
