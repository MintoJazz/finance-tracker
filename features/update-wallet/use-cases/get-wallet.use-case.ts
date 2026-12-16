import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type GetWalletDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    findWalletById: (id: number, contextId: number) => Promise<WalletSummary | null>;
};

/** `success(null)` quando a carteira não existe no contexto; `failure` é recusa ou falha. */
export function makeGetWallet({ findSpaceAccess, findWalletById }: GetWalletDeps) {
    return (session: Session, id: number): Promise<Result<WalletSummary | null>> =>
        runWithSpaceAccess(
            session,
            {
                useCase: "GetWallet",
                permission: "canViewBalances",
                deniedMessage: "Sem permissão para visualizar as carteiras deste contexto!",
            },
            findSpaceAccess,
            async () => success(await findWalletById(id, session.contextId)),
        );
}
