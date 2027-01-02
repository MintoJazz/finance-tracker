import "server-only";
import { bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { bindInstallmentRepository } from "@/domain/installments/infra/instances";
import { bindMovementRepository } from "@/domain/movements/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeArchiveInstallment } from "./use-cases/archive-installment.use-case";

export const archiveInstallment = makeArchiveInstallment({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction((client) => {
        const { lockBalance } = bindMovementRepository(client);
        const { findByIdAndContextId, listParcelsStatus } = bindInstallmentRepository(client);
        const { archiveAccount } = bindAgreementRepository(client);
        return { lockBalance, findByIdAndContextId, listParcelsStatus, archiveAccount };
    }),
});
