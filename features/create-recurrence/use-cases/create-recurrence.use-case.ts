import type { CategoryClassificationValues } from "@/domain/categories/models/category-classification.schema";
import type { NewRecurrence } from "@/domain/recurrences/models/recurrence-form.schema";
import type { RecurrenceRef } from "@/domain/recurrences/models/recurrence.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";
import type { CreateRecurrenceFormValues } from "../schemas/create-recurrence.schema";

export type CreateRecurrenceTx = {
    resolveSubcategoryId: (contextId: number, data: CategoryClassificationValues) => Promise<number>;
    create: (data: NewRecurrence) => Promise<RecurrenceRef>;
};

export type CreateRecurrenceDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<CreateRecurrenceTx>;
};

export function makeCreateRecurrence({ findSpaceAccess, runInTransaction }: CreateRecurrenceDeps) {
    return (session: Session, data: CreateRecurrenceFormValues): Promise<Result<RecurrenceRef>> =>
        runWithSpaceAccess(session, { useCase: "CreateRecurrence", permission: "canManageBalances", deniedMessage: "Sem permissão para criar recorrências neste contexto!" }, findSpaceAccess, async () =>
            // Categoria, subcategoria e recorrência na mesma transação.
            success(
                await runInTransaction(async (tx) => {
                    const subcategoryId = await tx.resolveSubcategoryId(session.contextId, data);
                    return tx.create({ ...data, contextId: session.contextId, subcategoryId });
                }),
            ),
        );
}
