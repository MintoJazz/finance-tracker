import { toAccountOptions } from "@/domain/operations/core/account-options";
import type { AccountOption } from "@/domain/operations/models/operation-options.schema";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type GetFormOptionsDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    listActiveWallets: (contextId: number) => Promise<WalletSummary[]>;
};

/** As carteiras que um parcelamento mês a mês pode sugerir ao pagar. */
export function makeGetFormOptions({ findSpaceAccess, listActiveWallets }: GetFormOptionsDeps) {
    return (session: Session): Promise<Result<AccountOption[]>> =>
        runWithSpaceAccess(session, { useCase: "GetInstallmentEditOptions", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar as opções deste contexto!" }, findSpaceAccess, async () =>
            success(toAccountOptions(await listActiveWallets(session.contextId), [])),
        );
}
