import "server-only";
import { bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { bindInstallmentRepository, installmentRepository } from "@/domain/installments/infra/instances";
import { bindMovementRepository } from "@/domain/movements/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeCloseInstallment } from "./use-cases/close-installment.use-case";
import { makePreviewCloseInstallment } from "./use-cases/preview-close-installment.use-case";

/** Até 120 parcelas, cada uma com até 2 estornos: a transação precisa de mais que o padrão (5 s). */
const TRANSACTION_OPTIONS = { maxWait: 10_000, timeout: 30_000 } as const;

export const previewCloseInstallment = makePreviewCloseInstallment({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findByIdAndContextId: installmentRepository.findByIdAndContextId,
    listParcelsStatus: installmentRepository.listParcelsStatus,
});

export const closeInstallment = makeCloseInstallment({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction((client) => {
        const { lockBalance } = bindMovementRepository(client);
        const { findByIdAndContextId, listParcelsStatus, findCardById, adjustValues } = bindInstallmentRepository(client);
        const { findContract, updateEndsAt, addAmountEntry, archiveAccount } = bindAgreementRepository(client);
        return { lockBalance, findByIdAndContextId, listParcelsStatus, findCardById, adjustValues, findContract, updateEndsAt, addAmountEntry, archiveAccount };
    }, TRANSACTION_OPTIONS),
});
