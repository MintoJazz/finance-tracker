import "server-only";
import { bindAgreementQueries, bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { bindCardRepository } from "@/domain/cards/infra/instances";
import { bindCategoryRepository } from "@/domain/categories/infra/instances";
import { bindMovementRepository } from "@/domain/movements/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { bindWalletRepository } from "@/domain/wallets/infra/instances";
import type { DbClient } from "@/lib/server/db-client";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeGetOneTime } from "./use-cases/get-one-time.use-case";
import { makeUpdateOneTime } from "./use-cases/update-one-time.use-case";

const bindLoadPorts = (client: DbClient) => {
    const { listAgreementAccounts, listSettlementLinks } = bindAgreementQueries(client);
    return { listAgreementAccounts, listSettlementLinks, findContract: bindAgreementRepository(client).findContract, listLiveEntries: bindMovementRepository(client).listLiveEntries };
};

export const getOneTime = makeGetOneTime({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction(bindLoadPorts),
});

export const updateOneTime = makeUpdateOneTime({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction((client) => {
        const { lockBalance, renameLiveEntries, reclassifyAccrual, createReversal, createEntry } = bindMovementRepository(client);
        const { updateAccount, moveOneTime, addAmountEntry, deleteSettlementRules, saveSettlementRule } = bindAgreementRepository(client);
        return {
            ...bindLoadPorts(client),
            lockBalance, renameLiveEntries, reclassifyAccrual, createReversal, createEntry,
            updateAccount, moveOneTime, addAmountEntry, deleteSettlementRules, saveSettlementRule,
            resolveSubcategoryId: bindCategoryRepository(client).resolveSubcategoryId,
            findWallet: bindWalletRepository(client).findByIdAndContextId,
            findCard: bindCardRepository(client).findByIdAndContextId,
        };
    }),
});
