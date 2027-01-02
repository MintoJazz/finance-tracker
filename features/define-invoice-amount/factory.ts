import "server-only";
import { bindCardRepository } from "@/domain/cards/infra/instances";
import { bindMovementRepository } from "@/domain/movements/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { bindLoadCycleToPay } from "@/features/pay-cycle/factory";
import type { DbClient } from "@/lib/server/db-client";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeClearInvoiceAmount, makeDefineInvoiceAmount } from "./use-cases/define-invoice-amount.use-case";
import { makeGetInvoiceAmount } from "./use-cases/get-invoice-amount.use-case";

const deps = {
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction((client: DbClient) => {
        const { lockBalance, listLiveEntries, createEntry, createReversal } = bindMovementRepository(client);
        return {
            lockBalance,
            listLiveEntries,
            createEntry,
            createReversal,
            findCard: bindCardRepository(client).findByIdAndContextId,
            loadCycle: bindLoadCycleToPay(client),
        };
    }),
};

export const getInvoiceAmount = makeGetInvoiceAmount(deps);
export const defineInvoiceAmount = makeDefineInvoiceAmount(deps);
export const clearInvoiceAmount = makeClearInvoiceAmount(deps);
