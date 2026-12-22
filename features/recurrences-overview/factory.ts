import "server-only";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { recurrenceQueries } from "@/domain/recurrences/infra/instances";
import { makeListRecurrences } from "./use-cases/list-recurrences.use-case";

export const listRecurrences = makeListRecurrences({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listRecurrences: recurrenceQueries.listRecurrences,
});
