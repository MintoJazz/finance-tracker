import type { RecurrenceEntity, RecurrenceRef } from "@/domain/recurrences/models/recurrence.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { ArchiveRecurrenceInput } from "../schemas/archive-recurrence.schema";

export type ArchiveRecurrenceDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    findByIdAndContextId: (id: number, contextId: number) => Promise<RecurrenceEntity | null>;
    archive: (id: number, contextId: number) => Promise<RecurrenceRef>;
};

export function makeArchiveRecurrence({ findSpaceAccess, findByIdAndContextId, archive }: ArchiveRecurrenceDeps) {
    return (session: Session, data: ArchiveRecurrenceInput): Promise<Result<RecurrenceRef>> =>
        runWithSpaceAccess(session, { useCase: "ArchiveRecurrence", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar as recorrências deste contexto!" }, findSpaceAccess, async () => {
            const recurrence = await findByIdAndContextId(data.id, session.contextId);
            if (!recurrence) return failure("Recorrência não encontrada.");
            if (recurrence.isArchived) return failure("Esta recorrência já está arquivada.");

            return success(await archive(data.id, session.contextId));
        });
}
