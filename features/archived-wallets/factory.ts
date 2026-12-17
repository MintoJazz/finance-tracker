import "server-only";
import { balanceAmountQueries } from "@/domain/movements/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeWalletQueries } from "@/domain/wallets/infra/instances";
import { makeListArchivedWallets } from "./use-cases/list-archived-wallets.use-case";

const walletQueries = makeWalletQueries(balanceAmountQueries.sumByBalance);

export const listArchivedWallets = makeListArchivedWallets({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listWalletsByContextId: walletQueries.listWalletsByContextId,
});
