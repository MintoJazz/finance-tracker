import "server-only";
import { balanceAmountQueries } from "@/domain/movements/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeWalletQueries } from "@/domain/wallets/infra/instances";
import { makeListWallets } from "./use-cases/list-wallets.use-case";

const walletQueries = makeWalletQueries(balanceAmountQueries.sumByBalance);

export const listWallets = makeListWallets({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listWalletsByContextId: walletQueries.listWalletsByContextId,
});
