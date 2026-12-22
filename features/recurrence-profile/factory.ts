import "server-only";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { cycleQueries } from "@/domain/cycles/infra/instances";
import { recurrenceQueries } from "@/domain/recurrences/infra/instances";
import { makeGetRecurrenceCycles } from "./use-cases/get-recurrence-cycles.use-case";
import { makeGetRecurrence } from "./use-cases/get-recurrence.use-case";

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
