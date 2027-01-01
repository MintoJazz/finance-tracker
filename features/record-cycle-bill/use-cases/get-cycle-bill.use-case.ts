import type { CycleToPay } from "@/domain/cycles/core/plan-cycle-payment";
import { unrecordedCycleBlocker } from "@/domain/cycles/core/plan-unrecorded-cycle";
import type { CycleDirection } from "@/domain/cycles/models/cycle-list-item.schema";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { toCivilString } from "@/lib/civil-date";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";

export type GetCycleBillDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<{
        loadCycle: (contextId: number, ref: CycleRef, today: Date) => Promise<{ cycle: CycleToPay }>;
    }>;
    now?: () => Date;
};

/** O que a tela mostra ao abrir. */
export interface CycleBillPreview {
    name: string;
    direction: CycleDirection;
    dueDate: string;
    /** Previsto pelo contrato, em centavos; zero sem valor definido. */
    expected: number;
    /** O acordo não tem categoria, e a conta precisa de uma. */
    needsCategory: boolean;
}

/** Lê o ciclo a confirmar, ou diz por que ele não está mais assim. Nada aqui vale ao gravar. */
export function makeGetCycleBill({ findSpaceAccess, runInTransaction, now = () => new Date() }: GetCycleBillDeps) {
    return (session: Session, ref: CycleRef): Promise<Result<CycleBillPreview>> =>
        runWithSpaceAccess(
            session,
            {
                useCase: "GetCycleBill",
                permission: "canManageBalances",
                deniedMessage: "Sem permissão para registrar contas neste contexto!",
            },
            findSpaceAccess,
            async () => {
                const today = now();
                const { cycle } = await runInTransaction(({ loadCycle }) => loadCycle(session.contextId, ref, today));
                const blocker = unrecordedCycleBlocker(cycle, toCivilString(today));
                if (blocker) return failure(blocker);
                const { description, direction, dueDate, expected, categoryId } = cycle;
                return success({ name: description, direction, dueDate, expected, needsCategory: categoryId === null });
            },
        );
}
