import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type ListArchivedRecurrencesDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    listArchivedRecurrences: (contextId: number) => Promise<RecurrenceSummary[]>;
};

export function makeListArchivedRecurrences({ findSpaceAccess, listArchivedRecurrences }: ListArchivedRecurrencesDeps) {
    return (session: Session): Promise<Result<RecurrenceSummary[]>> =>
        runWithSpaceAccess(session, { useCase: "ListArchivedRecurrences", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar as recorrências deste contexto!" }, findSpaceAccess, async () =>
            success(await listArchivedRecurrences(session.contextId)),
        );
}
