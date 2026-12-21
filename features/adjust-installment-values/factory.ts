import "server-only";
import { bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { toSubcategoryOption } from "@/domain/categories/core/subcategory-option";
import { bindInstallmentRepository, makeInstallmentQueries } from "@/domain/installments/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { prisma } from "@/lib/server/prisma";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeAdjustInstallmentValues } from "./use-cases/adjust-installment-values.use-case";
import { makeGetInstallment } from "./use-cases/get-installment.use-case";

/** Até 120 parcelas, cada uma com até 2 lançamentos: a transação precisa de mais que o padrão (5 s). */
const TRANSACTION_OPTIONS = { maxWait: 10_000, timeout: 30_000 } as const;

const installmentQueries = makeInstallmentQueries({ toSubcategoryOption });

export const getInstallment = makeGetInstallment({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findInstallmentById: installmentQueries.findInstallmentById,
});

export const adjustInstallmentValues = makeAdjustInstallmentValues({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction(
        (client) => {
            const installments = bindInstallmentRepository(client);
            const agreements = bindAgreementRepository(client);
            return {
                findByIdAndContextId: installments.findByIdAndContextId,
                findCardById: installments.findCardById,
                listParcelsStatus: installments.listParcelsStatus,
                adjustValues: installments.adjustValues,
                findContract: agreements.findContract,
                updateEndsAt: agreements.updateEndsAt,
                addAmountEntry: agreements.addAmountEntry,
            };
        },
        prisma,
        TRANSACTION_OPTIONS,
    ),
});
