import "server-only";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { recurrenceQueries } from "@/domain/recurrences/infra/instances";
import { makeListArchivedRecurrences } from "./use-cases/list-archived-recurrences.use-case";

export const listArchivedRecurrences = makeListArchivedRecurrences({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listArchivedRecurrences: recurrenceQueries.listArchivedRecurrences,
});
