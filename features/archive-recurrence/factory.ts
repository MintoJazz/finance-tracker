import "server-only";
import { recurrenceRepository } from "@/domain/recurrences/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeArchiveRecurrence } from "./use-cases/archive-recurrence.use-case";

export const archiveRecurrence = makeArchiveRecurrence({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findByIdAndContextId: recurrenceRepository.findByIdAndContextId,
    archive: recurrenceRepository.archive,
});
