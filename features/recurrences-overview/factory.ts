import "server-only";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { toSubcategoryOption } from "@/domain/categories/core/subcategory-option";
import { overdueBalanceQueries } from "@/domain/movements/infra/instances";
import { makeRecurrenceQueries } from "@/domain/recurrences/infra/instances";
import { makeListRecurrences } from "./use-cases/list-recurrences.use-case";

const recurrenceQueries = makeRecurrenceQueries({
    findOverdueBalanceIds: overdueBalanceQueries.findOverdueBalanceIds,
    toSubcategoryOption,
});

export const listRecurrences = makeListRecurrences({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listRecurrences: recurrenceQueries.listRecurrences,
});
