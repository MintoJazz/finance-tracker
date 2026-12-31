import "server-only";
import { bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { bindCardRepository, cardQueries } from "@/domain/cards/infra/instances";
import { bindCategoryRepository, categoryQueries } from "@/domain/categories/infra/instances";
import { bindRecurrenceRepository } from "@/domain/recurrences/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { bindWalletRepository, walletQueries } from "@/domain/wallets/infra/instances";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeCreateRecurrence } from "./use-cases/create-recurrence.use-case";
import { makeGetFormOptions } from "./use-cases/get-form-options.use-case";

export const getFormOptions = makeGetFormOptions({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listActiveCategoryOptions: categoryQueries.listActiveCategoryOptions,
    listActiveSubcategoryOptions: categoryQueries.listActiveSubcategoryOptions,
    listActiveWallets: walletQueries.listActiveWallets,
    listActiveCards: cardQueries.listActiveCards,
});

export const createRecurrence = makeCreateRecurrence({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction((client) => ({
        resolveSubcategoryId: bindCategoryRepository(client).resolveSubcategoryId,
        create: bindRecurrenceRepository(client).create,
        findWallet: bindWalletRepository(client).findByIdAndContextId,
        findCard: bindCardRepository(client).findByIdAndContextId,
        saveSettlementRule: bindAgreementRepository(client).saveSettlementRule,
    })),
});
