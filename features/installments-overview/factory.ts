import "server-only";
import { installmentQueries } from "@/domain/installments/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeListInstallments } from "./use-cases/list-installments.use-case";

export const listInstallments = makeListInstallments({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listInstallments: installmentQueries.listInstallments,
});
