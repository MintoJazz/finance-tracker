import type { RecurrenceDetails } from "@/domain/recurrences/models/recurrence.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type GetRecurrenceDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    findRecurrenceById: (id: number, contextId: number) => Promise<RecurrenceDetails | null>;
};

/** `success(null)` quando a recorrência não existe no contexto; `failure` é recusa ou falha. */
export function makeGetRecurrence({ findSpaceAccess, findRecurrenceById }: GetRecurrenceDeps) {
    return (session: Session, id: number): Promise<Result<RecurrenceDetails | null>> =>
        runWithSpaceAccess(session, { useCase: "GetRecurrence", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar as recorrências deste contexto!" }, findSpaceAccess, async () =>
            success(await findRecurrenceById(id, session.contextId)),
        );
}
