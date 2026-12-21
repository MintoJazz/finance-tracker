import type { RecurrenceFilters, RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { Page, PageRequest } from "@/types/pagination.types";

export type ListRecurrencesDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    listRecurrences: (contextId: number, pageRequest: PageRequest, filters: RecurrenceFilters) => Promise<Page<RecurrenceSummary>>;
};

export function makeListRecurrences({ findSpaceAccess, listRecurrences }: ListRecurrencesDeps) {
    return (
        session: Session,
        { pageRequest, filters }: { pageRequest: PageRequest; filters: RecurrenceFilters },
    ): Promise<Result<Page<RecurrenceSummary>>> =>
        runWithSpaceAccess(session, { useCase: "ListRecurrences", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar as recorrências deste contexto!" }, findSpaceAccess, async () =>
            success(await listRecurrences(session.contextId, pageRequest, filters)),
        );
}
