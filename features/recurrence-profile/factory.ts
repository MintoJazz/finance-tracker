import "server-only";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { cycleQueries } from "@/domain/cycles/infra/instances";
import { toSubcategoryOption } from "@/domain/categories/core/subcategory-option";
import { overdueBalanceQueries } from "@/domain/movements/infra/instances";
import { makeRecurrenceQueries } from "@/domain/recurrences/infra/instances";
import { makeGetRecurrenceCycles } from "./use-cases/get-recurrence-cycles.use-case";
import { makeGetRecurrence } from "./use-cases/get-recurrence.use-case";

const recurrenceQueries = makeRecurrenceQueries({
    findOverdueBalanceIds: overdueBalanceQueries.findOverdueBalanceIds,
    toSubcategoryOption,
});

export const getRecurrence = makeGetRecurrence({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findRecurrenceById: recurrenceQueries.findRecurrenceById,
});

export const getRecurrenceCycles = makeGetRecurrenceCycles({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findRecurrenceById: recurrenceQueries.findRecurrenceById,
    findCycleRulesInWindow: cycleQueries.findCycleRulesInWindow,
    aggregateCycles: cycleQueries.aggregateCycles,
});
