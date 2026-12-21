import type { DbClient } from "@/lib/server/db-client";
import { InstallmentPrismaQueries, type InstallmentQueriesDeps } from "./repositories/installment-prisma.queries";
import { InstallmentPrismaRepository } from "./repositories/installment-prisma.repository";

export const installmentRepository = new InstallmentPrismaRepository();

export const bindInstallmentRepository = (client: DbClient) => new InstallmentPrismaRepository(client);

/** A subcategoria é de `categories`: a factory liga (DIR-ARQ-024). */
export const makeInstallmentQueries = (deps: InstallmentQueriesDeps) =>
    new InstallmentPrismaQueries({ ...deps, listParcelsStatus: installmentRepository.listParcelsStatus });
