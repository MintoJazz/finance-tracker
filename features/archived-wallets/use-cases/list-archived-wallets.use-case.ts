import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import type { BaseFilter } from "@/types/filters.types";
import type { Page, PageRequest } from "@/types/pagination.types";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type ListArchivedWalletsDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    listWalletsByContextId: (
        contextId: number,
        pageRequest: PageRequest,
        filter: BaseFilter,
    ) => Promise<Page<WalletSummary>>;
};

export function makeListArchivedWallets({ findSpaceAccess, listWalletsByContextId }: ListArchivedWalletsDeps) {
    return (session: Session, pageRequest: PageRequest): Promise<Result<Page<WalletSummary>>> =>
        runWithSpaceAccess(
            session,
            {
                useCase: "ListArchivedWallets",
                permission: "canViewBalances",
                deniedMessage: "Sem permissão para visualizar as carteiras deste contexto!",
            },
            findSpaceAccess,
            async () => success(await listWalletsByContextId(session.contextId, pageRequest, { archivedOnly: true })),
        );
}
