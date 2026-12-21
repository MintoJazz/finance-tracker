import "server-only";
import { bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { toSubcategoryOption } from "@/domain/categories/core/subcategory-option";
import { bindInstallmentRepository, makeInstallmentQueries } from "@/domain/installments/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeAdjustInstallmentDeadlines } from "./use-cases/adjust-installment-deadlines.use-case";
import { makeGetInstallment } from "./use-cases/get-installment.use-case";

const installmentQueries = makeInstallmentQueries({ toSubcategoryOption });

export const getInstallment = makeGetInstallment({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findInstallmentById: installmentQueries.findInstallmentById,
});

export const adjustInstallmentDeadlines = makeAdjustInstallmentDeadlines({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction(
        (client) => {
            const installments = bindInstallmentRepository(client);
            const agreements = bindAgreementRepository(client);
            return {
                findByIdAndContextId: installments.findByIdAndContextId,
                listParcelsStatus: installments.listParcelsStatus,
                findContract: agreements.findContract,
                saveRule: agreements.saveRule,
                deleteRulesAfter: agreements.deleteRulesAfter,
                updateEndsAt: agreements.updateEndsAt,
            };
        },
    ),
});
