import type { DbClient } from "@/lib/server/db-client";
import { MovementPrismaRepository } from "./repositories/movement-prisma.repository";
import { BalanceAmountPrismaQueries } from "./repositories/balance-amount-prisma.queries";
import { CardStatementPrismaQueries } from "./repositories/card-statement-prisma.queries";
import { OverdueBalancePrismaQueries } from "./repositories/overdue-balance-prisma.queries";
import type { CyclePeriodFinder } from "./repositories/link-periods";
import { MovementStatementPrismaFetcher } from "./repositories/movement-statement-prisma.fetcher";
import { WalletStatementPrismaQueries } from "./repositories/wallet-statement-prisma.queries";

export const balanceAmountQueries = new BalanceAmountPrismaQueries();
export const movementRepository = new MovementPrismaRepository();
export const overdueBalanceQueries = new OverdueBalancePrismaQueries();

const movementStatementFetcher = new MovementStatementPrismaFetcher();

// O localizador de ciclo é de `cycles`: quem liga é a factory (DIR-ARQ-024).
export const makeWalletStatementQueries = (periodFinder: CyclePeriodFinder) =>
    new WalletStatementPrismaQueries(movementStatementFetcher, periodFinder);

export const makeCardStatementQueries = (periodFinder: CyclePeriodFinder) =>
    new CardStatementPrismaQueries(movementStatementFetcher, periodFinder);

export const bindMovementRepository = (client: DbClient) => new MovementPrismaRepository(client);
