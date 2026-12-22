import "server-only";
import { bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { cardQueries } from "@/domain/cards/infra/instances";
import { bindInstallmentRepository, installmentQueries } from "@/domain/installments/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeChangeInstallmentCard } from "./use-cases/change-installment-card.use-case";
import { makeGetInstallment } from "./use-cases/get-installment.use-case";
import { makeGetFormOptions } from "./use-cases/get-form-options.use-case";

export const getInstallment = makeGetInstallment({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findInstallmentById: installmentQueries.findInstallmentById,
});

export const getFormOptions = makeGetFormOptions({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listCardOptions: cardQueries.listCardOptions,
});

export const changeInstallmentCard = makeChangeInstallmentCard({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction(
        (client) => {
            const installments = bindInstallmentRepository(client);
            const agreements = bindAgreementRepository(client);
            return {
                findByIdAndContextId: installments.findByIdAndContextId,
                findCardById: installments.findCardById,
                listParcelsStatus: installments.listParcelsStatus,
                changeCard: installments.changeCard,
                findSettlementRule: agreements.findSettlementRule,
                saveSettlementRule: agreements.saveSettlementRule,
            };
        },
    ),
});
