import "server-only";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { installmentQueries } from "@/domain/installments/infra/instances";
import { makeListArchivedInstallments } from "./use-cases/list-archived-installments.use-case";

export const listArchivedInstallments = makeListArchivedInstallments({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listArchivedInstallments: installmentQueries.listArchivedInstallments,
});
