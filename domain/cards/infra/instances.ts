import type { DbClient } from "@/lib/server/db-client";
import type { AgreementLedger } from "@/types/agreement-ledger.types";
import { CardPrismaQueries, type SumByBalance } from "./repositories/card-prisma.queries";
import { CardPrismaRepository } from "./repositories/card-prisma.repository";

/** Soma do razão e vigência do contrato são de outros domínios: quem liga é a factory (DIR-ARQ-024). */
export const makeCardQueries = (sumByBalance: SumByBalance, ledger: AgreementLedger) =>
    new CardPrismaQueries(sumByBalance, ledger);
export const cardRepository = new CardPrismaRepository();

export const bindCardRepository = (client: DbClient) => new CardPrismaRepository(client);
