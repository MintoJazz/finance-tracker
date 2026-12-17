import type { DbClient } from "@/lib/server/db-client";
import { WalletPrismaQueries, type SumByBalance } from "./repositories/wallet-prisma.queries";
import { WalletPrismaRepository } from "./repositories/wallet-prisma.repository";

/** O saldo é de `movements`: quem liga a soma é a factory (DIR-ARQ-024). */
export const makeWalletQueries = (sumByBalance: SumByBalance) => new WalletPrismaQueries(sumByBalance);
export const walletRepository = new WalletPrismaRepository();

export const bindWalletRepository = (client: DbClient) => new WalletPrismaRepository(client);
