import type { RecurrenceEntity, RecurrenceRef } from "@/domain/recurrences/models/recurrence.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { SetRecurrenceActiveInput } from "../schemas/set-recurrence-active.schema";

export type SetRecurrenceActiveDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    findByIdAndContextId: (id: number, contextId: number) => Promise<RecurrenceEntity | null>;
    setActive: (id: number, contextId: number, isActive: boolean) => Promise<RecurrenceRef & { isActive: boolean }>;
};

export function makeSetRecurrenceActive({ findSpaceAccess, findByIdAndContextId, setActive }: SetRecurrenceActiveDeps) {
    return (session: Session, data: SetRecurrenceActiveInput): Promise<Result<RecurrenceRef & { isActive: boolean }>> =>
        runWithSpaceAccess(session, { useCase: "SetRecurrenceActive", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar as recorrências deste contexto!" }, findSpaceAccess, async () => {
            const recurrence = await findByIdAndContextId(data.id, session.contextId);
            if (!recurrence) return failure("Recorrência não encontrada.");
            if (recurrence.isArchived) return failure("Não é possível alterar uma recorrência arquivada.");

            return success(await setActive(data.id, session.contextId, data.isActive));
        });
}
