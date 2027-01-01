import "server-only";
import { bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { bindCategoryRepository } from "@/domain/categories/infra/instances";
import { bindMovementRepository } from "@/domain/movements/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { bindLoadCycleToPay } from "@/features/pay-cycle/factory";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeGetCycleBill } from "./use-cases/get-cycle-bill.use-case";
import { makeRecordCycleBill } from "./use-cases/record-cycle-bill.use-case";

export const getCycleBill = makeGetCycleBill({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction((client) => ({ loadCycle: bindLoadCycleToPay(client) })),
});

export const recordCycleBill = makeRecordCycleBill({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction((client) => {
        const { lockBalance, createEntry } = bindMovementRepository(client);
        return {
            lockBalance,
            createEntry,
            loadCycle: bindLoadCycleToPay(client),
            resolveSubcategoryId: bindCategoryRepository(client).resolveSubcategoryId,
            setAgreementCategory: bindAgreementRepository(client).setCategory,
        };
    }),
});
