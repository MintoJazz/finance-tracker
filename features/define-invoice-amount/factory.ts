import "server-only";
import { bindCardRepository } from "@/domain/cards/infra/instances";
import { bindCyclePeriodFetcher, cyclePeriodFetcher } from "@/domain/cycles/infra/instances";
import { bindMovementRepository, movementRepository } from "@/domain/movements/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { bindLoadCycleToPay } from "@/features/pay-cycle/factory";
import type { DbClient } from "@/lib/server/db-client";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeClearInvoiceAmount, makeDefineInvoiceAmount } from "./use-cases/define-invoice-amount.use-case";
import { makeGetInvoiceAmount } from "./use-cases/get-invoice-amount.use-case";
import { makeItemizeInvoices, makeListUnitemizedInvoices } from "./use-cases/unitemized-invoices";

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

/** As faturas com valor a detalhar, para quem oferece "Já está no total da fatura". Quem chama já checou o acesso. */
export const listUnitemizedInvoices = makeListUnitemizedInvoices({
    listLiveAdjustments: movementRepository.listLiveAdjustments,
    lookupPeriods: cyclePeriodFetcher.lookup,
});

/** Tira do valor não detalhado o que vai ser lançado, na transação de quem lança. */
export const bindItemizeInvoices = (client: DbClient) => {
    const { lockBalance, listLiveAdjustments, createEntry, createReversal } = bindMovementRepository(client);
    return makeItemizeInvoices({ lockBalance, listLiveAdjustments, createEntry, createReversal, lookupPeriods: bindCyclePeriodFetcher(client).lookup });
};
