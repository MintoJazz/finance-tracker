import "server-only";
import { bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { cardQueries } from "@/domain/cards/infra/instances";
import { bindCategoryRepository, categoryQueries } from "@/domain/categories/infra/instances";
import { bindInstallmentRepository } from "@/domain/installments/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { prisma } from "@/lib/server/prisma";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeCreateInstallment } from "./use-cases/create-installment.use-case";
import { makeGetFormOptions } from "./use-cases/get-form-options.use-case";

/** Até 120 parcelas, cada uma com até 2 lançamentos: a transação precisa de mais que o padrão (5 s). */
const TRANSACTION_OPTIONS = { maxWait: 10_000, timeout: 30_000 } as const;

export const getFormOptions = makeGetFormOptions({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listActiveCategoryOptions: categoryQueries.listActiveCategoryOptions,
    listActiveSubcategoryOptions: categoryQueries.listActiveSubcategoryOptions,
    listCardOptions: cardQueries.listCardOptions,
});

export const createInstallment = makeCreateInstallment({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction(
        (client) => {
            const installments = bindInstallmentRepository(client);
            return {
                findCardById: installments.findCardById,
                create: installments.create,
                resolveSubcategoryId: bindCategoryRepository(client).resolveSubcategoryId,
                saveSettlementRule: bindAgreementRepository(client).saveSettlementRule,
            };
        },
        prisma,
        TRANSACTION_OPTIONS,
    ),
});
