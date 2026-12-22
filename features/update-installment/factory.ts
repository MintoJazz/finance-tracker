import "server-only";
import { bindInstallmentRepository, installmentQueries } from "@/domain/installments/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeUpdateInstallmentName } from "./use-cases/update-installment-name.use-case";
import { makeGetInstallment } from "./use-cases/get-installment.use-case";

export const getInstallment = makeGetInstallment({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findInstallmentById: installmentQueries.findInstallmentById,
});

export const updateInstallmentName = makeUpdateInstallmentName({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction(
        (client) => {
            const installments = bindInstallmentRepository(client);
            return { findByIdAndContextId: installments.findByIdAndContextId, updateName: installments.updateName };
        },
    ),
});
