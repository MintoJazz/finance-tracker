import "server-only";
import { cyclePeriodFetcher } from "@/domain/cycles/infra/instances";
import { balanceAmountQueries, makeWalletStatementQueries } from "@/domain/movements/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeWalletQueries } from "@/domain/wallets/infra/instances";
import { makeGetWalletDetails } from "./use-cases/get-wallet-details.use-case";
import { makeListWalletStatementEntries } from "./use-cases/list-wallet-statement-entries.use-case";

const walletQueries = makeWalletQueries(balanceAmountQueries.sumByBalance);
const statementQueries = makeWalletStatementQueries(cyclePeriodFetcher);

export const getWalletDetails = makeGetWalletDetails({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findWalletDetailsById: walletQueries.findWalletDetailsById,
});

export const listWalletStatementEntries = makeListWalletStatementEntries({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findWalletById: walletQueries.findWalletById,
    listStatement: statementQueries.list,
    statementTypeOptions: statementQueries.typeOptions,
});
