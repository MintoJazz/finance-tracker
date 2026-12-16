import { Page, PageRequest } from "@/types/pagination.types";
import { BaseFilter } from "@/types/filters.types";
import { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { WalletDetails } from "@/domain/wallets/models/wallet-details.schema";

export interface IWalletQueries {
    listWalletsByContextId(
        contextId: number,
        pageRequest: PageRequest,
        filter?: BaseFilter
    ): Promise<Page<WalletSummary>>;
    /** Todas as carteiras ativas, sem paginação, para seletores que mostram saldo. */
    listActiveWallets(contextId: number): Promise<WalletSummary[]>;
    /** Inclui arquivadas, com `isArchived` (DIR-ARQ-010). */
    findWalletById(id: number, contextId: number): Promise<WalletSummary | null>;
    findWalletDetailsById(id: number, contextId: number): Promise<WalletDetails | null>;
}
