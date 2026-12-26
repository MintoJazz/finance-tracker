import type { CardSummary } from "@/domain/cards/models/card.schema";
import type { SubcategoryOption } from "@/domain/categories/models/category.schema";
import { toAccountOptions } from "@/domain/operations/core/account-options";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import type { EntityOption } from "@/types/entity.types";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type GetInitialOptionsDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    listActiveWallets: (contextId: number) => Promise<WalletSummary[]>;
    listActiveCards: (contextId: number) => Promise<CardSummary[]>;
    listActiveCategoryOptions: (contextId: number) => Promise<EntityOption[]>;
    listActiveSubcategoryOptions: (contextId: number) => Promise<SubcategoryOption[]>;
};

/** O que o assistente precisa para abrir: contas (carteiras e cartões ativos) e categorias. */
export function makeGetInitialOptions({ findSpaceAccess, listActiveWallets, listActiveCards, listActiveCategoryOptions, listActiveSubcategoryOptions }: GetInitialOptionsDeps) {
    return (session: Session): Promise<Result<OperationOptions>> =>
        runWithSpaceAccess(session, { useCase: "GetOperationInitialOptions", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar as contas deste contexto!" }, findSpaceAccess, async () => {
            const { contextId } = session;
            const [wallets, cards, categories, subcategories] = await Promise.all([
                listActiveWallets(contextId),
                listActiveCards(contextId),
                listActiveCategoryOptions(contextId),
                listActiveSubcategoryOptions(contextId),
            ]);
            return success({ accounts: toAccountOptions(wallets, cards), categories, subcategories });
        });
}
