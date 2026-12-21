import "server-only";
import { bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { toSubcategoryOption } from "@/domain/categories/core/subcategory-option";
import { overdueBalanceQueries } from "@/domain/movements/infra/instances";
import { makeRecurrenceQueries, recurrenceRepository } from "@/domain/recurrences/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeAdjustRecurrenceAmount } from "./use-cases/adjust-recurrence-amount.use-case";
import { makeGetRecurrence } from "./use-cases/get-recurrence.use-case";

const recurrenceQueries = makeRecurrenceQueries({
    findOverdueBalanceIds: overdueBalanceQueries.findOverdueBalanceIds,
    toSubcategoryOption,
});

export const getRecurrence = makeGetRecurrence({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findRecurrenceById: recurrenceQueries.findRecurrenceById,
});

export const adjustRecurrenceAmount = makeAdjustRecurrenceAmount({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findByIdAndContextId: recurrenceRepository.findByIdAndContextId,
    runInTransaction: makeRunInTransaction((client) => {
        const agreements = bindAgreementRepository(client);
        return { findContract: agreements.findContract, addAmountEntry: agreements.addAmountEntry };
    }),
});
