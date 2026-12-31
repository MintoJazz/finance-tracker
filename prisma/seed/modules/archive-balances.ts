/**
 * Arquiva contas depois de todo o histórico: conta removida não recebe movimento (DIR-DB-011).
 * Fica no fim do registro.
 */
import { ANA_WALLETS } from "../keys";
import type { SeedModule } from "../types";

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export const archiveBalancesModule: SeedModule = {
  name: "archive-balances",
  profiles: ["dev", "demo"],
  dependsOn: [
    "ana-wallets",
    "ana-transactions",
    "ana-credit-cards",
    "ana-installments",
    "ana-invoices",
    "claims",
  ],
  async run(ctx) {
    const { prisma } = ctx;
    const { santanderAntigo } = ctx.get(ANA_WALLETS);

    for (const account of [santanderAntigo]) {
      const { _max } = await prisma.entry.aggregate({
        where: { movements: { some: { balanceId: account.id } } },
        _max: { createdAt: true },
      });
      const dayAfterLastEntry = new Date((_max.createdAt?.getTime() ?? Date.now()) + DAY_IN_MS);

      await prisma.balance.update({
        where: { id: account.id },
        data: { removedAt: account.archivedAt ? new Date(account.archivedAt) : dayAfterLastEntry },
      });
    }
  },
};
