import "server-only";
import { bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { bindCardRepository, cardQueries } from "@/domain/cards/infra/instances";
import { bindCategoryRepository, categoryQueries } from "@/domain/categories/infra/instances";
import { bindMovementRepository } from "@/domain/movements/infra/instances";
import { bindRecurrenceRepository, recurrenceQueries } from "@/domain/recurrences/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { bindWalletRepository, walletQueries } from "@/domain/wallets/infra/instances";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeGetFormOptions } from "./use-cases/get-form-options.use-case";
import { makeGetRecurrence } from "./use-cases/get-recurrence.use-case";
import { makeUpdateRecurrence } from "./use-cases/update-recurrence.use-case";

export const getRecurrence = makeGetRecurrence({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findRecurrenceById: recurrenceQueries.findRecurrenceById,
});

export const getFormOptions = makeGetFormOptions({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listActiveCategoryOptions: categoryQueries.listActiveCategoryOptions,
    listActiveSubcategoryOptions: categoryQueries.listActiveSubcategoryOptions,
    listActiveWallets: walletQueries.listActiveWallets,
    listActiveCards: cardQueries.listActiveCards,
});

export const updateRecurrence = makeUpdateRecurrence({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction((client) => {
        const { findSettlementRule, saveSettlementRule, deleteSettlementRules } = bindAgreementRepository(client);
        const recurrences = bindRecurrenceRepository(client);
        return {
            findByIdAndContextId: recurrences.findByIdAndContextId,
            update: recurrences.update,
            hasLiveEntries: bindMovementRepository(client).hasLiveEntries,
            findWallet: bindWalletRepository(client).findByIdAndContextId,
            findCard: bindCardRepository(client).findByIdAndContextId,
            findSettlementRule,
            saveSettlementRule,
            deleteSettlementRules,
            resolveSubcategoryId: bindCategoryRepository(client).resolveSubcategoryId,
        };
    }),
});
