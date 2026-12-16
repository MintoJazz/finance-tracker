import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import type { BaseFilter } from "@/types/filters.types";
import type { Page, PageRequest } from "@/types/pagination.types";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type ListWalletsDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    listWalletsByContextId: (
        contextId: number,
        pageRequest: PageRequest,
        filter: BaseFilter,
    ) => Promise<Page<WalletSummary>>;
};

export function makeListWallets({ findSpaceAccess, listWalletsByContextId }: ListWalletsDeps) {
    return (session: Session, { pageRequest, search }: { pageRequest: PageRequest; search?: string }): Promise<Result<Page<WalletSummary>>> =>
        runWithSpaceAccess(
            session,
            {
                useCase: "ListWallets",
                permission: "canViewBalances",
                deniedMessage: "Sem permissão para visualizar as carteiras deste contexto!",
            },
            findSpaceAccess,
            async () => success(await listWalletsByContextId(session.contextId, pageRequest, { search })),
        );
}
