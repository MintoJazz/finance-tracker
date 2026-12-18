import type { DbClient } from "@/lib/server/db-client";
import { AgreementPrismaRepository } from "./repositories/agreement-prisma.repository";

export const agreementRepository = new AgreementPrismaRepository();

export const bindAgreementRepository = (client: DbClient) => new AgreementPrismaRepository(client);
