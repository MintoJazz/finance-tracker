import "server-only";
import { bindCategoryRepository, categoryQueries } from "@/domain/categories/infra/instances";
import { bindRecurrenceRepository } from "@/domain/recurrences/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeCreateRecurrence } from "./use-cases/create-recurrence.use-case";
import { makeGetFormOptions } from "./use-cases/get-form-options.use-case";

export const getFormOptions = makeGetFormOptions({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listActiveCategoryOptions: categoryQueries.listActiveCategoryOptions,
    listActiveSubcategoryOptions: categoryQueries.listActiveSubcategoryOptions,
});

export const createRecurrence = makeCreateRecurrence({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction((client) => ({
        resolveSubcategoryId: bindCategoryRepository(client).resolveSubcategoryId,
        create: bindRecurrenceRepository(client).create,
    })),
});
