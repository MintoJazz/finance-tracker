import "server-only";
import { bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { makeCardQueries } from "@/domain/cards/infra/instances";
import { toSubcategoryOption } from "@/domain/categories/core/subcategory-option";
import { bindInstallmentRepository, makeInstallmentQueries } from "@/domain/installments/infra/instances";
import { balanceAmountQueries } from "@/domain/movements/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeChangeInstallmentCard } from "./use-cases/change-installment-card.use-case";
import { makeGetInstallment } from "./use-cases/get-installment.use-case";
import { makeGetFormOptions } from "./use-cases/get-form-options.use-case";

const cardQueries = makeCardQueries(balanceAmountQueries.sumByBalance);

const installmentQueries = makeInstallmentQueries({ toSubcategoryOption });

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
