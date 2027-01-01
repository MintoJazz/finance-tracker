import type { CycleToPay } from "@/domain/cycles/core/plan-cycle-payment";
import { planCycleWaiver } from "@/domain/cycles/core/plan-unrecorded-cycle";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { buildCycleWaiver } from "@/domain/movements/core/build-cycle-waiver";
import type { EntryRecord } from "@/domain/movements/models/entry.schema";
import { toCivilString } from "@/lib/civil-date";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";

export type WaiveCycleTx = {
    lockBalance: (contextId: number, balanceId: number) => Promise<void>;
    loadCycle: (contextId: number, ref: CycleRef, today: Date) => Promise<{ cycle: CycleToPay }>;
    createEntry: (contextId: number, entry: EntryRecord) => Promise<{ id: number }>;
};

export type WaiveCycleDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<WaiveCycleTx>;
    now?: () => Date;
};

/** "Não houve cobrança": dispensa só este ciclo, que sai das pendências sem virar gasto (`DIR-DOM-042`). */
export function makeWaiveCycle({ findSpaceAccess, runInTransaction, now = () => new Date() }: WaiveCycleDeps) {
    return (session: Session, ref: CycleRef): Promise<Result<void>> =>
        runWithSpaceAccess(
            session,
            {
                useCase: "WaiveCycle",
                permission: "canManageBalances",
                deniedMessage: "Sem permissão para dispensar ciclos neste contexto!",
            },
            findSpaceAccess,
            async () => {
                const { contextId } = session;
                const today = now();
                await runInTransaction(async (tx) => {
                    // Um pagamento ao mesmo tempo espera a vez; o que vale é o que se lê depois da trava.
                    await tx.lockBalance(contextId, ref.id);
                    const { cycle } = await tx.loadCycle(contextId, ref, today);
                    await tx.createEntry(contextId, buildCycleWaiver(planCycleWaiver(cycle, toCivilString(today))));
                });
                return success(undefined);
            },
        );
}
