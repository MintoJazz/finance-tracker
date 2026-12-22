import type { DbClient } from "@/lib/server/db-client";
import { toSubcategoryOption } from "@/domain/categories/core/subcategory-option";
import { InstallmentPrismaQueries, type InstallmentQueriesDeps } from "./repositories/installment-prisma.queries";
import { InstallmentPrismaRepository } from "./repositories/installment-prisma.repository";

export const installmentRepository = new InstallmentPrismaRepository();

export const bindInstallmentRepository = (client: DbClient) => new InstallmentPrismaRepository(client);

/** O construtor serve a testes e casos especiais; as factories usam `installmentQueries`. */
export const makeInstallmentQueries = (deps: InstallmentQueriesDeps) =>
    new InstallmentPrismaQueries({ ...deps, listParcelsStatus: installmentRepository.listParcelsStatus });
/** A subcategoria é de `categories`, domínio base (DEC-029). */
export const installmentQueries = makeInstallmentQueries({ toSubcategoryOption });
