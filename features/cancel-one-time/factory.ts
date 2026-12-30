import "server-only";
import { bindAgreementQueries, bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { bindMovementRepository } from "@/domain/movements/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeCancelOneTime } from "./use-cases/cancel-one-time.use-case";

export const cancelOneTime = makeCancelOneTime({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction((client) => {
        const { lockBalance, listLiveEntries, createReversal } = bindMovementRepository(client);
        const { listAgreementAccounts, listSettlementLinks } = bindAgreementQueries(client);
        const { archiveAccount } = bindAgreementRepository(client);
        return { lockBalance, listLiveEntries, createReversal, listAgreementAccounts, listSettlementLinks, archiveAccount };
    }),
});
