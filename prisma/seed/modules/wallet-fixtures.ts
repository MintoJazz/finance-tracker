/** Fixtures dos specs de integração das queries de carteira (DIR-TEST-003). */
import { BalanceType, MovementDirection } from "../../generated/prisma/enums";
import { createTransfer, reverseEntry } from "../factories/entry.factory";
import { createUser } from "../factories/user.factory";
import { createWallets } from "../factories/wallet.factory";
import { WALLET_FIXTURE_USERS as USERS, WALLET_FIXTURES as F } from "../presets/wallet-fixtures.preset";
import type { SeedModule } from "../types";

export const walletFixturesModule: SeedModule = {
  name: "wallet-fixtures",
  // Também em `dev`: a integração usa o mesmo DATABASE_URL do desenvolvimento.
  profiles: ["test", "dev"],
  async run(ctx) {
    const { prisma } = ctx;
    const space = await createUser(prisma, ctx.passwordHash, USERS.owner);

    const [, , , reversed, counterpart, archived] = await createWallets(prisma, space, [
      { name: F.withBalance.name, initialBalance: { amount: F.withBalance.amount, date: F.withBalance.date } },
      {
        name: F.negative.name,
        initialBalance: {
          amount: Math.abs(F.negative.amount),
          direction: MovementDirection.DEBIT,
          date: F.negative.date,
        },
      },
      { name: F.idle.name },
      { name: F.reversed.name },
      { name: F.counterpart.name },
      {
        name: F.archived.name,
        initialBalance: { amount: F.archived.amount, date: F.archived.date },
      },
      {
        name: F.reserve.name,
        type: BalanceType.RESERVE,
        initialBalance: { amount: F.reserve.amount, date: F.reserve.date },
      },
    ]);

    // Arquivada só depois do lançamento: conta removida não recebe movimento (DIR-DB-011).
    await prisma.balance.update({ where: { id: archived.id }, data: { removedAt: new Date() } });

    const transfer = await createTransfer(prisma, {
      fromBalanceId: counterpart.id,
      toBalanceId: reversed.id,
      description: "Fixture: transferência estornada",
      amount: F.reversed.transferred,
      date: F.reversed.date,
    });
    await reverseEntry(prisma, {
      originalEntryId: transfer.id,
      balanceId: reversed.id,
      counterpartBalanceId: counterpart.id,
      description: "Fixture: estorno da transferência",
      amount: F.reversed.transferred,
      originalDirection: MovementDirection.CREDIT,
      date: F.reversed.date,
    });

    const other = await createUser(prisma, ctx.passwordHash, USERS.other);
    await createWallets(prisma, other, [
      { name: F.otherContext.name, initialBalance: { amount: F.otherContext.amount, date: F.otherContext.date } },
    ]);
  },
};
