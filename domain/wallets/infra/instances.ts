import type { DbClient } from "@/lib/server/db-client";
import { balanceAmountQueries } from "@/domain/movements/infra/instances";
import { WalletPrismaQueries, type SumByBalance } from "./repositories/wallet-prisma.queries";
import { WalletPrismaRepository } from "./repositories/wallet-prisma.repository";

/** O construtor serve a testes e casos especiais; as factories usam `walletQueries`. */
export const makeWalletQueries = (sumByBalance: SumByBalance) => new WalletPrismaQueries(sumByBalance);
/** O saldo é de `movements`, domínio base (DEC-029). */
export const walletQueries = makeWalletQueries(balanceAmountQueries.sumByBalance);
export const walletRepository = new WalletPrismaRepository();

export const bindWalletRepository = (client: DbClient) => new WalletPrismaRepository(client);
