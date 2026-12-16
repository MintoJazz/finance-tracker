import type { DbClient } from "@/lib/server/db-client";
// Aresta temporária (DIR-ARQ-023): some quando `movements` migrar.
import { BalanceAmountPrismaQueries } from "@/modules/movements/infra/repositories/balance-amount-prisma.queries";
import { WalletPrismaQueries } from "./repositories/wallet-prisma.queries";
import { WalletPrismaRepository } from "./repositories/wallet-prisma.repository";

const balanceAmounts = new BalanceAmountPrismaQueries();

export const walletQueries = new WalletPrismaQueries((ids) => balanceAmounts.sumByBalance(ids));
export const walletRepository = new WalletPrismaRepository();

export const bindWalletRepository = (client: DbClient) => new WalletPrismaRepository(client);
