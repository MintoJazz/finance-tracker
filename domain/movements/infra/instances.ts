import { BalanceAmountPrismaQueries } from "./repositories/balance-amount-prisma.queries";
import { CardStatementPrismaQueries } from "./repositories/card-statement-prisma.queries";
import type { CyclePeriodFinder } from "./repositories/link-periods";
import { MovementStatementPrismaFetcher } from "./repositories/movement-statement-prisma.fetcher";
import { WalletStatementPrismaQueries } from "./repositories/wallet-statement-prisma.queries";

export const balanceAmountQueries = new BalanceAmountPrismaQueries();

const movementStatementFetcher = new MovementStatementPrismaFetcher();

// O localizador de ciclo é de `cycles`: quem liga é a factory (DIR-ARQ-024).
export const makeWalletStatementQueries = (periodFinder: CyclePeriodFinder) =>
    new WalletStatementPrismaQueries(movementStatementFetcher, periodFinder);

export const makeCardStatementQueries = (periodFinder: CyclePeriodFinder) =>
    new CardStatementPrismaQueries(movementStatementFetcher, periodFinder);
