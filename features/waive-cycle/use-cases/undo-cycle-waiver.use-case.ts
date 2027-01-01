import { planWaiverUndo } from "@/domain/cycles/core/plan-unrecorded-cycle";
import type { CycleRange } from "@/domain/cycles/models/cycle-primitives.schema";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";

export type UndoCycleWaiverTx = {
    lockBalance: (contextId: number, balanceId: number) => Promise<void>;
    loadCycle: (contextId: number, ref: CycleRef, today: Date) => Promise<{ period: CycleRange | null }>;
    listLiveEntries: (balanceId: number, contextId: number, period: CycleRange | null) => Promise<LiveEntry[]>;
    createReversal: (contextId: number, entryId: number) => Promise<{ id: number }>;
};

export type UndoCycleWaiverDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<UndoCycleWaiverTx>;
    now?: () => Date;
};

/** Desfaz a dispensa por estorno (`DIR-DB-029`): o ciclo volta a ficar sem registro, a confirmar. */
export function makeUndoCycleWaiver({ findSpaceAccess, runInTransaction, now = () => new Date() }: UndoCycleWaiverDeps) {
    return (session: Session, ref: CycleRef): Promise<Result<void>> =>
        runWithSpaceAccess(
            session,
            {
                useCase: "UndoCycleWaiver",
                permission: "canManageBalances",
                deniedMessage: "Sem permissão para desfazer dispensas neste contexto!",
            },
            findSpaceAccess,
            async () => {
                const { contextId } = session;
                await runInTransaction(async (tx) => {
                    await tx.lockBalance(contextId, ref.id);
                    const { period } = await tx.loadCycle(contextId, ref, now());
                    const waivers = planWaiverUndo(ref, await tx.listLiveEntries(ref.id, contextId, period));
                    for (const { id } of waivers) await tx.createReversal(contextId, id);
                });
                return success(undefined);
            },
        );
}
