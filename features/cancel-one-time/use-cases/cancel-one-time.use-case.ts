import { resolveSettlementRoute } from "@/domain/agreements/core/settlement-route";
import type { AgreementAccount, SettlementLink } from "@/domain/agreements/models/agreement-account.schema";
import { planOneTimeCancel } from "@/domain/cycles/core/plan-one-time-cancel";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import { DomainError } from "@/lib/domain-error";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";
import type { CancelOneTimeInput } from "../schemas/cancel-one-time.schema";

export type CancelOneTimeTx = {
    lockBalance: (contextId: number, balanceId: number) => Promise<void>;
    listAgreementAccounts: (contextId: number) => Promise<AgreementAccount[]>;
    listSettlementLinks: (balanceIds: number[], contextId: number) => Promise<SettlementLink[]>;
    listLiveEntries: (balanceId: number, contextId: number, period: null) => Promise<LiveEntry[]>;
    createReversal: (contextId: number, entryId: number) => Promise<{ id: number }>;
    archiveAccount: (balanceId: number, contextId: number) => Promise<void>;
};

export type CancelOneTimeDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<CancelOneTimeTx>;
};

const isOneTime = ({ type, contract }: AgreementAccount) => (type === "PAYABLE" || type === "RECEIVABLE") && contract.frequency === "ONCE";

/** Cancela o pontual sem pagamento: estorna o que ele lançou e arquiva a conta. Nada é apagado (`DIR-DB-029`). */
export function makeCancelOneTime({ findSpaceAccess, runInTransaction }: CancelOneTimeDeps) {
    return (session: Session, { id }: CancelOneTimeInput): Promise<Result<void>> =>
        runWithSpaceAccess(
            session,
            {
                useCase: "CancelOneTime",
                permission: "canManageBalances",
                deniedMessage: "Sem permissão para cancelar lançamentos marcados neste contexto!",
            },
            findSpaceAccess,
            async () => {
                const { contextId } = session;
                await runInTransaction(async (tx) => {
                    // Um pagamento ao mesmo tempo espera a vez e encontra o acordo já cancelado.
                    await tx.lockBalance(contextId, id);
                    const accounts = await tx.listAgreementAccounts(contextId);
                    const account = accounts.find((candidate) => candidate.id === id);
                    if (!account || !isOneTime(account)) throw new DomainError("Este lançamento não existe mais. Atualize a página e tente de novo.");

                    const links = await tx.listSettlementLinks(accounts.map((candidate) => candidate.id), contextId);
                    if (resolveSettlementRoute(id, contextId, links).kind === "OTHER_SPACE") {
                        throw new DomainError("Este lançamento é com outra pessoa e não pode ser cancelado por aqui.");
                    }

                    for (const entry of planOneTimeCancel(await tx.listLiveEntries(id, contextId, null))) await tx.createReversal(contextId, entry.id);
                    // Por último: o estorno só aceita conta ativa.
                    await tx.archiveAccount(id, contextId);
                });
                return success(undefined);
            },
        );
}
