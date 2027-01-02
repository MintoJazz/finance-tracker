import "server-only";
import { bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { bindCardRepository, cardQueries } from "@/domain/cards/infra/instances";
import { bindCategoryRepository, categoryQueries } from "@/domain/categories/infra/instances";
import { bindCyclePeriodFetcher } from "@/domain/cycles/infra/instances";
import { bindMovementRepository } from "@/domain/movements/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { bindWalletRepository, walletQueries } from "@/domain/wallets/infra/instances";
import { bindItemizeInvoices, listUnitemizedInvoices } from "@/features/define-invoice-amount/factory";
import { bindSettleCycle } from "@/features/pay-cycle/factory";
import { civilToLocalMidnight } from "@/lib/civil-date";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeExecuteOperation } from "./use-cases/execute-operation.use-case";
import { makeGetInitialOptions } from "./use-cases/get-initial-options.use-case";
import { makeNodeHandlers } from "./use-cases/node-handlers";

export const getInitialOptions = makeGetInitialOptions({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listActiveWallets: walletQueries.listActiveWallets,
    listActiveCards: cardQueries.listActiveCards,
    listUnitemizedInvoices,
    listActiveCategoryOptions: categoryQueries.listActiveCategoryOptions,
    listActiveSubcategoryOptions: categoryQueries.listActiveSubcategoryOptions,
});

/** O registro de handlers: cada tipo de nó liga à porta de escrita do dono, dentro da transação. */
export const executeOperation = makeExecuteOperation({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction((client) =>
        makeNodeHandlers({
            findWallet: bindWalletRepository(client).findByIdAndContextId,
            findCard: bindCardRepository(client).findByIdAndContextId,
            resolveSubcategoryId: bindCategoryRepository(client).resolveSubcategoryId,
            createEntry: bindMovementRepository(client).createEntry,
            settleCycle: bindSettleCycle(client),
            itemizeInvoices: bindItemizeInvoices(client),
            createAgreementAccount: bindAgreementRepository(client).createAccount,
            saveSettlementRule: bindAgreementRepository(client).saveSettlementRule,
            findCyclePeriod: async (_contextId, cardId, date) => {
                const lookup = await bindCyclePeriodFetcher(client).lookup([cardId]);
                return lookup({ balanceId: cardId, date: civilToLocalMidnight(date) });
            },
        }),
    ),
});
