import "server-only";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeArchiveInstallment } from "./use-cases/archive-installment.use-case";

export const archiveInstallment = makeArchiveInstallment({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
});
