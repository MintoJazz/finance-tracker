import "server-only";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { walletQueries } from "@/domain/wallets/infra/instances";
import { makeListWallets } from "./use-cases/list-wallets.use-case";

export const listWallets = makeListWallets({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listWalletsByContextId: walletQueries.listWalletsByContextId,
});
