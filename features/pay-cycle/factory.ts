import "server-only";
import { agreementQueries, bindAgreementQueries, bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { bindCardRepository } from "@/domain/cards/infra/instances";
import { bindCyclePeriodFetcher, bindCycleQueries, cycleQueries } from "@/domain/cycles/infra/instances";
import { bindInstallmentRepository, installmentRepository } from "@/domain/installments/infra/instances";
import { bindMovementRepository } from "@/domain/movements/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { bindWalletRepository, walletRepository } from "@/domain/wallets/infra/instances";
import { civilToLocalMidnight } from "@/lib/civil-date";
import type { DbClient } from "@/lib/server/db-client";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeGetCycleToPay } from "./use-cases/get-cycle-to-pay.use-case";
import { makeLoadCycleToPay } from "./use-cases/load-cycle-to-pay";
import { makeSettleCycle } from "./use-cases/settle-cycle";
import { makeUndoCyclePayment } from "./use-cases/undo-cycle-payment.use-case";

/** O ciclo como está no razão, para as outras operações sobre um ciclo. Quem chama já checou o acesso. */
export const bindLoadCycleToPay = (client: DbClient) => {
    const { listAgreementAccounts, listSettlementLinks } = bindAgreementQueries(client);
    return makeLoadCycleToPay({
        listAgreementAccounts,
        listSettlementLinks,
        aggregateCycles: bindCycleQueries(client).aggregateCycles,
        listParcelsStatus: bindInstallmentRepository(client).listParcelsStatus,
    });
};

const bindFindInvoicePeriod = (client: DbClient) => async (cardId: number, date: string) => {
    const lookup = await bindCyclePeriodFetcher(client).lookup([cardId]);
    return lookup({ balanceId: cardId, date: civilToLocalMidnight(date) });
};

export const getCycleToPay = makeGetCycleToPay({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    loadCycleToPay: makeLoadCycleToPay({
        listAgreementAccounts: agreementQueries.listAgreementAccounts,
        listSettlementLinks: agreementQueries.listSettlementLinks,
        aggregateCycles: cycleQueries.aggregateCycles,
        listParcelsStatus: installmentRepository.listParcelsStatus,
    }),
    findWallet: walletRepository.findByIdAndContextId,
});

/** Grava o pagamento na transação de quem chama (a operação), que também checa o acesso. */
export const bindSettleCycle = (client: DbClient) =>
    makeSettleCycle({
        lockBalance: bindMovementRepository(client).lockBalance,
        loadCycleToPay: bindLoadCycleToPay(client),
        findWallet: bindWalletRepository(client).findByIdAndContextId,
        findCard: bindCardRepository(client).findByIdAndContextId,
        findInvoicePeriod: bindFindInvoicePeriod(client),
        createEntry: bindMovementRepository(client).createEntry,
        setAgreementCategory: bindAgreementRepository(client).setCategory,
    });

export const undoCyclePayment = makeUndoCyclePayment({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction((client) => {
        const { lockBalance, listLiveEntries, createReversal } = bindMovementRepository(client);
        return {
            lockBalance,
            listLiveEntries,
            createReversal,
            loadCycleToPay: bindLoadCycleToPay(client),
            findInvoicePeriod: bindFindInvoicePeriod(client),
        };
    }),
});
