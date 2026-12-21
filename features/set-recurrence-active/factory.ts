import "server-only";
import { recurrenceRepository } from "@/domain/recurrences/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeSetRecurrenceActive } from "./use-cases/set-recurrence-active.use-case";

export const setRecurrenceActive = makeSetRecurrenceActive({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findByIdAndContextId: recurrenceRepository.findByIdAndContextId,
    setActive: recurrenceRepository.setActive,
});
