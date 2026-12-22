import type { DbClient } from "@/lib/server/db-client";
import { balanceAmountQueries } from "@/domain/movements/infra/instances";
import { CardPrismaQueries, type SumByBalance } from "./repositories/card-prisma.queries";
import { CardPrismaRepository } from "./repositories/card-prisma.repository";

/** O construtor serve a testes e casos especiais; as factories usam `cardQueries`. */
export const makeCardQueries = (sumByBalance: SumByBalance) => new CardPrismaQueries(sumByBalance);
/** A soma do razão é de `movements`, domínio base (DEC-029). */
export const cardQueries = makeCardQueries(balanceAmountQueries.sumByBalance);
export const cardRepository = new CardPrismaRepository();

export const bindCardRepository = (client: DbClient) => new CardPrismaRepository(client);
