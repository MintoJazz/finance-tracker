import "server-only";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { walletQueries } from "@/domain/wallets/infra/instances";
import { makeListArchivedWallets } from "./use-cases/list-archived-wallets.use-case";

export const listArchivedWallets = makeListArchivedWallets({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listWalletsByContextId: walletQueries.listWalletsByContextId,
});
