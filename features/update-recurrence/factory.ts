import "server-only";
import { bindCategoryRepository, categoryQueries } from "@/domain/categories/infra/instances";
import { toSubcategoryOption } from "@/domain/categories/core/subcategory-option";
import { overdueBalanceQueries } from "@/domain/movements/infra/instances";
import { bindRecurrenceRepository, makeRecurrenceQueries } from "@/domain/recurrences/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeGetFormOptions } from "./use-cases/get-form-options.use-case";
import { makeGetRecurrence } from "./use-cases/get-recurrence.use-case";
import { makeUpdateRecurrence } from "./use-cases/update-recurrence.use-case";

const recurrenceQueries = makeRecurrenceQueries({
    findOverdueBalanceIds: overdueBalanceQueries.findOverdueBalanceIds,
    toSubcategoryOption,
});

export const getRecurrence = makeGetRecurrence({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findRecurrenceById: recurrenceQueries.findRecurrenceById,
});

export const getFormOptions = makeGetFormOptions({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listActiveCategoryOptions: categoryQueries.listActiveCategoryOptions,
    listActiveSubcategoryOptions: categoryQueries.listActiveSubcategoryOptions,
});

export const updateRecurrence = makeUpdateRecurrence({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction((client) => {
        const recurrences = bindRecurrenceRepository(client);
        return {
            findByIdAndContextId: recurrences.findByIdAndContextId,
            update: recurrences.update,
            resolveSubcategoryId: bindCategoryRepository(client).resolveSubcategoryId,
        };
    }),
});
