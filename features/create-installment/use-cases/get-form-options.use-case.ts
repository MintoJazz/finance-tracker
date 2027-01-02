import type { SubcategoryOption } from "@/domain/categories/models/category.schema";
import type { CardSummary } from "@/domain/cards/models/card.schema";
import type { UnitemizedInvoice } from "@/domain/cycles/models/unitemized-invoice.schema";
import { toAccountOptions, withUnitemizedInvoices } from "@/domain/operations/core/account-options";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import type { EntityOption } from "@/types/entity.types";
import type { InstallmentFormOptions } from "../schemas/form-options.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type GetFormOptionsDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    listActiveCategoryOptions: (contextId: number) => Promise<EntityOption[]>;
    listActiveSubcategoryOptions: (contextId: number) => Promise<SubcategoryOption[]>;
    listActiveWallets: (contextId: number) => Promise<WalletSummary[]>;
    listActiveCards: (contextId: number) => Promise<CardSummary[]>;
    listUnitemizedInvoices: (contextId: number, cardIds: number[]) => Promise<Map<number, UnitemizedInvoice[]>>;
};

export function makeGetFormOptions({ findSpaceAccess, listActiveCategoryOptions, listActiveSubcategoryOptions, listActiveWallets, listActiveCards, listUnitemizedInvoices }: GetFormOptionsDeps) {
    return (session: Session): Promise<Result<InstallmentFormOptions>> =>
        runWithSpaceAccess(session, { useCase: "GetInstallmentFormOptions", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar as opções deste contexto!" }, findSpaceAccess, async () => {
            const [categories, subcategories, wallets, cards] = await Promise.all([
                listActiveCategoryOptions(session.contextId),
                listActiveSubcategoryOptions(session.contextId),
                listActiveWallets(session.contextId),
                listActiveCards(session.contextId),
            ]);
            const unitemized = await listUnitemizedInvoices(session.contextId, cards.map(({ id }) => id));
            return success({ accounts: withUnitemizedInvoices(toAccountOptions(wallets, cards), unitemized), categories, subcategories });
        });
}
