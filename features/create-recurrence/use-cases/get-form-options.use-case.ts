import type { CardSummary } from "@/domain/cards/models/card.schema";
import { toAccountOptions } from "@/domain/operations/core/account-options";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import type { SubcategoryOption } from "@/domain/categories/models/category.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { EntityOption } from "@/types/entity.types";

export type GetFormOptionsDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    listActiveCategoryOptions: (contextId: number) => Promise<EntityOption[]>;
    listActiveSubcategoryOptions: (contextId: number) => Promise<SubcategoryOption[]>;
    listActiveWallets: (contextId: number) => Promise<WalletSummary[]>;
    listActiveCards: (contextId: number) => Promise<CardSummary[]>;
};

export function makeGetFormOptions({ findSpaceAccess, listActiveCategoryOptions, listActiveSubcategoryOptions, listActiveWallets, listActiveCards }: GetFormOptionsDeps) {
    return (session: Session): Promise<Result<OperationOptions>> =>
        runWithSpaceAccess(session, { useCase: "GetRecurrenceFormOptions", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar as opções deste contexto!" }, findSpaceAccess, async () => {
            const [categories, subcategories, wallets, cards] = await Promise.all([
                listActiveCategoryOptions(session.contextId),
                listActiveSubcategoryOptions(session.contextId),
                listActiveWallets(session.contextId),
                listActiveCards(session.contextId),
            ]);
            return success({ accounts: toAccountOptions(wallets, cards), categories, subcategories });
        });
}
