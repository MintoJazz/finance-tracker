import type { CardSummary } from "@/domain/cards/models/card.schema";
import type { SubcategoryOption } from "@/domain/categories/models/category.schema";
import type { UnitemizedInvoice } from "@/domain/cycles/models/unitemized-invoice.schema";
import { toAccountOptions, withUnitemizedInvoices } from "@/domain/operations/core/account-options";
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
    listUnitemizedInvoices: (contextId: number, cardIds: number[]) => Promise<Map<number, UnitemizedInvoice[]>>;
    listActiveCategoryOptions: (contextId: number) => Promise<EntityOption[]>;
    listActiveSubcategoryOptions: (contextId: number) => Promise<SubcategoryOption[]>;
};

/** O que o assistente precisa para abrir: contas (carteiras e cartões ativos) e categorias. */
export function makeGetInitialOptions({ findSpaceAccess, listActiveWallets, listActiveCards, listActiveCategoryOptions, listActiveSubcategoryOptions, listUnitemizedInvoices }: GetInitialOptionsDeps) {
    return (session: Session): Promise<Result<OperationOptions>> =>
        runWithSpaceAccess(session, { useCase: "GetOperationInitialOptions", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar as contas deste contexto!" }, findSpaceAccess, async () => {
            const { contextId } = session;
            const [wallets, cards, categories, subcategories] = await Promise.all([
                listActiveWallets(contextId),
                listActiveCards(contextId),
                listActiveCategoryOptions(contextId),
                listActiveSubcategoryOptions(contextId),
            ]);
            const unitemized = await listUnitemizedInvoices(contextId, cards.map(({ id }) => id));
            return success({ accounts: withUnitemizedInvoices(toAccountOptions(wallets, cards), unitemized), categories, subcategories });
        });
}
