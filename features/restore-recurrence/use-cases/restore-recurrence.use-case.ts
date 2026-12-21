import type { RecurrenceEntity, RecurrenceRef } from "@/domain/recurrences/models/recurrence.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RestoreRecurrenceInput } from "../schemas/restore-recurrence.schema";

export type RestoreRecurrenceDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    findByIdAndContextId: (id: number, contextId: number) => Promise<RecurrenceEntity | null>;
    restore: (id: number, contextId: number) => Promise<RecurrenceRef>;
};

export function makeRestoreRecurrence({ findSpaceAccess, findByIdAndContextId, restore }: RestoreRecurrenceDeps) {
    return (session: Session, data: RestoreRecurrenceInput): Promise<Result<RecurrenceRef>> =>
        runWithSpaceAccess(session, { useCase: "RestoreRecurrence", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar as recorrências deste contexto!" }, findSpaceAccess, async () => {
            const recurrence = await findByIdAndContextId(data.id, session.contextId);
            if (!recurrence) return failure("Recorrência não encontrada.");
            if (!recurrence.isArchived) return failure("Esta recorrência não está arquivada.");

            return success(await restore(data.id, session.contextId));
        });
}
