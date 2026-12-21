import type { CategoryClassificationValues } from "@/domain/categories/models/category-classification.schema";
import { RecurrenceDomainError } from "@/domain/recurrences/core/recurrence-errors";
import type { RecurrenceEntity, RecurrenceRef } from "@/domain/recurrences/models/recurrence.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";
import type { UpdateRecurrenceInput } from "../schemas/update-recurrence.schema";

export type UpdateRecurrenceTx = {
    findByIdAndContextId: (id: number, contextId: number) => Promise<RecurrenceEntity | null>;
    resolveSubcategoryId: (contextId: number, data: CategoryClassificationValues) => Promise<number>;
    update: (id: number, contextId: number, data: { name: string; subcategoryId: number }) => Promise<RecurrenceRef>;
};

export type UpdateRecurrenceDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<UpdateRecurrenceTx>;
};

export function makeUpdateRecurrence({ findSpaceAccess, runInTransaction }: UpdateRecurrenceDeps) {
    return (session: Session, data: UpdateRecurrenceInput): Promise<Result<RecurrenceRef>> =>
        runWithSpaceAccess(session, { useCase: "UpdateRecurrence", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar as recorrências deste contexto!" }, findSpaceAccess, async () =>
            success(
                await runInTransaction(async (tx) => {
                    const existing = await tx.findByIdAndContextId(data.id, session.contextId);
                    if (!existing) throw new RecurrenceDomainError("Recorrência não encontrada.");
                    if (existing.isArchived) throw new RecurrenceDomainError("Não é possível editar uma recorrência arquivada.");

                    const subcategoryId = await tx.resolveSubcategoryId(session.contextId, data);
                    return tx.update(data.id, session.contextId, { name: data.name, subcategoryId });
                }),
            ),
        );
}
