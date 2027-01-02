import "server-only";
import { bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { bindInstallmentRepository } from "@/domain/installments/infra/instances";
import { bindMovementRepository } from "@/domain/movements/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeDiscardInstallment } from "./use-cases/discard-installment.use-case";

/** Até 120 parcelas, cada uma com 2 estornos: a transação precisa de mais que o padrão (5 s). */
const TRANSACTION_OPTIONS = { maxWait: 10_000, timeout: 30_000 } as const;

export const discardInstallment = makeDiscardInstallment({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction((client) => {
        const { lockBalance } = bindMovementRepository(client);
        const { findByIdAndContextId, listParcelsStatus, findCardById, hasInvoicePayment, adjustValues } = bindInstallmentRepository(client);
        const { findContract, addAmountEntry, archiveAccount } = bindAgreementRepository(client);
        return { lockBalance, findByIdAndContextId, listParcelsStatus, findCardById, hasInvoicePayment, adjustValues, findContract, addAmountEntry, archiveAccount };
    }, TRANSACTION_OPTIONS),
});
