import "server-only";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { toSubcategoryOption } from "@/domain/categories/core/subcategory-option";
import { overdueBalanceQueries } from "@/domain/movements/infra/instances";
import { makeRecurrenceQueries } from "@/domain/recurrences/infra/instances";
import { makeListArchivedRecurrences } from "./use-cases/list-archived-recurrences.use-case";

const recurrenceQueries = makeRecurrenceQueries({
    findOverdueBalanceIds: overdueBalanceQueries.findOverdueBalanceIds,
    toSubcategoryOption,
});

export const listArchivedRecurrences = makeListArchivedRecurrences({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listArchivedRecurrences: recurrenceQueries.listArchivedRecurrences,
});
