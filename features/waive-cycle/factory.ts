import "server-only";
import { bindMovementRepository } from "@/domain/movements/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { bindLoadCycleToPay } from "@/features/pay-cycle/factory";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeUndoCycleWaiver } from "./use-cases/undo-cycle-waiver.use-case";
import { makeWaiveCycle } from "./use-cases/waive-cycle.use-case";

export const waiveCycle = makeWaiveCycle({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction((client) => {
        const { lockBalance, createEntry } = bindMovementRepository(client);
        return { lockBalance, createEntry, loadCycle: bindLoadCycleToPay(client) };
    }),
});

export const undoCycleWaiver = makeUndoCycleWaiver({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction((client) => {
        const { lockBalance, listLiveEntries, createReversal } = bindMovementRepository(client);
        return { lockBalance, listLiveEntries, createReversal, loadCycle: bindLoadCycleToPay(client) };
    }),
});
