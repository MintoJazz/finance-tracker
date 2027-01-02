import "server-only";
import { bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { bindCardRepository, cardQueries } from "@/domain/cards/infra/instances";
import { bindCategoryRepository, categoryQueries } from "@/domain/categories/infra/instances";
import { bindCyclePeriodFetcher } from "@/domain/cycles/infra/instances";
import { bindInstallmentRepository } from "@/domain/installments/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { bindWalletRepository, walletQueries } from "@/domain/wallets/infra/instances";
import { bindItemizeInvoices, listUnitemizedInvoices } from "@/features/define-invoice-amount/factory";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeCreateInstallment } from "./use-cases/create-installment.use-case";
import { makeGetFormOptions } from "./use-cases/get-form-options.use-case";

/** Até 120 parcelas, cada uma com até 2 lançamentos: a transação precisa de mais que o padrão (5 s). */
const TRANSACTION_OPTIONS = { maxWait: 10_000, timeout: 30_000 } as const;

export const getFormOptions = makeGetFormOptions({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listActiveCategoryOptions: categoryQueries.listActiveCategoryOptions,
    listActiveSubcategoryOptions: categoryQueries.listActiveSubcategoryOptions,
    listActiveWallets: walletQueries.listActiveWallets,
    listActiveCards: cardQueries.listActiveCards,
    listUnitemizedInvoices,
});

export const createInstallment = makeCreateInstallment({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction(
        (client) => ({
            findWallet: bindWalletRepository(client).findByIdAndContextId,
            findCard: bindCardRepository(client).findByIdAndContextId,
            findCyclePeriod: bindCyclePeriodFetcher(client).findPeriod,
            itemizeInvoices: bindItemizeInvoices(client),
            create: bindInstallmentRepository(client).create,
            resolveSubcategoryId: bindCategoryRepository(client).resolveSubcategoryId,
            saveSettlementRule: bindAgreementRepository(client).saveSettlementRule,
        }),
        TRANSACTION_OPTIONS,
    ),
});
