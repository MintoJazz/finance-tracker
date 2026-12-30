import type { DbClient } from "@/lib/server/db-client";
import { AgreementPrismaRepository } from "./repositories/agreement-prisma.repository";
import { AgreementPrismaQueries } from "./repositories/agreement-prisma.queries";

export const agreementRepository = new AgreementPrismaRepository();
export const agreementQueries = new AgreementPrismaQueries();

export const bindAgreementRepository = (client: DbClient) => new AgreementPrismaRepository(client);
export const bindAgreementQueries = (client: DbClient) => new AgreementPrismaQueries(client);
