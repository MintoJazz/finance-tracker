import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import type { WalletDetails } from "@/domain/wallets/models/wallet-details.schema";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type GetWalletDetailsDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    findWalletDetailsById: (id: number, contextId: number) => Promise<WalletDetails | null>;
};

/** `success(null)` quando a carteira não existe no contexto; `failure` é recusa ou falha. */
export function makeGetWalletDetails({ findSpaceAccess, findWalletDetailsById }: GetWalletDetailsDeps) {
    return (session: Session, id: number): Promise<Result<WalletDetails | null>> =>
        runWithSpaceAccess(
            session,
            {
                useCase: "GetWalletDetails",
                permission: "canViewBalances",
                deniedMessage: "Sem permissão para visualizar as carteiras deste contexto!",
            },
            findSpaceAccess,
            async () => success(await findWalletDetailsById(id, session.contextId)),
        );
}
