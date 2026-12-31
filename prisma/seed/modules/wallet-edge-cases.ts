/** Estados das telas de carteira que o cenário da Ana não cobre: vazio, paginação e bordas. */
import { MovementDirection } from "../../generated/prisma/enums";
import { createTransfer, reverseEntry } from "../factories/entry.factory";
import { createUser } from "../factories/user.factory";
import { createWallets } from "../factories/wallet.factory";
import { WALLET_EDGE_CASE_USERS as USERS, WALLET_EDGE_CASES as CASES } from "../presets/wallet-fixtures.preset";
import type { SeedModule } from "../types";
import { at } from "../utils/timeline";

export const walletEdgeCasesModule: SeedModule = {
  name: "wallet-edge-cases",
  profiles: ["dev"],
  async run(ctx) {
    const { prisma, timeline } = ctx;
    await createUser(prisma, ctx.passwordHash, USERS.empty);
    const space = await createUser(prisma, ctx.passwordHash, USERS.edges);

    const regular = Array.from({ length: CASES.regularCount }, (_, index) => ({
      name: `Conta ${String(index + 1).padStart(2, "0")}`,
      initialBalance: { amount: (index + 1) * 10000, date: at(timeline.day(-90)) },
    }));

    const wallets = await createWallets(prisma, space, [
      ...regular,
      { name: CASES.longName, initialBalance: { amount: 123456789, date: at(timeline.day(-60)) } },
      {
        name: CASES.overdraft,
        initialBalance: { amount: 87650, direction: MovementDirection.DEBIT, date: at(timeline.day(-30)) },
      },
      { name: CASES.reversed },
      { name: CASES.today, initialBalance: { amount: 5000, date: at(timeline.today) } },
    ]);

    const reversed = wallets.find((wallet) => wallet.name === CASES.reversed)!;
    const counterpart = wallets[0];
    const date = at(timeline.day(-45));
    const transfer = await createTransfer(prisma, {
      fromBalanceId: counterpart.id,
      toBalanceId: reversed.id,
      description: "Transferência feita por engano",
      amount: 3000,
      date,
    });
    await reverseEntry(prisma, {
      originalEntryId: transfer.id,
      balanceId: reversed.id,
      counterpartBalanceId: counterpart.id,
      description: "Estorno da transferência feita por engano",
      amount: 3000,
      originalDirection: MovementDirection.CREDIT,
      date,
    });
  },
};
