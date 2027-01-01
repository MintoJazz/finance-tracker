import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";
import { loadOneTime, type LoadOneTimeTx, type OneTimeToEdit } from "./load-one-time";

export type GetOneTimeDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<LoadOneTimeTx>;
};

/** O pontual para preencher a edição. */
export function makeGetOneTime({ findSpaceAccess, runInTransaction }: GetOneTimeDeps) {
    return (session: Session, id: number): Promise<Result<OneTimeToEdit>> =>
        runWithSpaceAccess(
            session,
            {
                useCase: "GetOneTime",
                permission: "canManageBalances",
                deniedMessage: "Sem permissão para editar lançamentos marcados neste contexto!",
            },
            findSpaceAccess,
            async () => success(await runInTransaction((tx) => loadOneTime(tx, session.contextId, id))),
        );
}
