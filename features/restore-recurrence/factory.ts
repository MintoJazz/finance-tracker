import "server-only";
import { recurrenceRepository } from "@/domain/recurrences/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeRestoreRecurrence } from "./use-cases/restore-recurrence.use-case";

export const restoreRecurrence = makeRestoreRecurrence({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findByIdAndContextId: recurrenceRepository.findByIdAndContextId,
    restore: recurrenceRepository.restore,
});
