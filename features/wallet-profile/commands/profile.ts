import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from "lucide-react";
import { operationHref } from "@/modules/operations/ui";
import { WALLET_LIST_ACTIONS, WALLET_VIEW_ACTION_ID } from "./list";
import type { WalletActionTarget, WalletItemAction } from "./types";

/** Nova operação com a carteira já escolhida. */
function walletOperationHref(nature: "PAY" | "RECEIVE", wallet: WalletActionTarget) {
    return operationHref({ nature, custodyBalanceId: wallet.id, custodyType: "WALLET" });
}

const WALLET_PROFILE_SPECIFIC_ACTIONS: WalletItemAction[] = [
    {
        id: "income",
        globalId: "receive",
        label: "Receber",
        icon: ArrowDownLeft,
        disabled: (ctx) => ctx.item.isArchived,
        href: (ctx) => walletOperationHref("RECEIVE", ctx.item),
    },
    {
        id: "expense",
        globalId: "pay",
        label: "Pagar",
        icon: ArrowUpRight,
        disabled: (ctx) => ctx.item.isArchived,
        href: (ctx) => walletOperationHref("PAY", ctx.item),
    },
    {
        id: "transfer",
        label: "Transferir",
        icon: ArrowLeftRight,
        disabled: (ctx) => ctx.item.isArchived,
        onClick: (ctx) => ctx.onTransfer?.(ctx.item),
        // Ainda não há operação de transferência
        hidden: (ctx) => !ctx.onTransfer,
    },
];

export const WALLET_PROFILE_ACTIONS: WalletItemAction[] = [
    ...WALLET_PROFILE_SPECIFIC_ACTIONS,
    ...WALLET_LIST_ACTIONS.filter((action) => action.id !== WALLET_VIEW_ACTION_ID),
];
