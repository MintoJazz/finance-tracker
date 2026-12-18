import type { DbClient } from "@/lib/server/db-client";
import { CardPrismaQueries, type SumByBalance } from "./repositories/card-prisma.queries";
import { CardPrismaRepository } from "./repositories/card-prisma.repository";

/** A soma do razão é de `movements`: quem liga é a factory (DIR-ARQ-024). */
export const makeCardQueries = (sumByBalance: SumByBalance) => new CardPrismaQueries(sumByBalance);
export const cardRepository = new CardPrismaRepository();

export const bindCardRepository = (client: DbClient) => new CardPrismaRepository(client);
