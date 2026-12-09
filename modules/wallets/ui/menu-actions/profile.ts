import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from "lucide-react";
import { WALLET_LIST_ACTIONS, WALLET_VIEW_ACTION_ID } from "./list";
import type { WalletItemAction } from "./types";

const WALLET_PROFILE_SPECIFIC_ACTIONS: WalletItemAction[] = [
    {
        id: "income",
        globalId: "receive",
        label: "Receber",
        icon: ArrowDownLeft,
        disabled: (ctx) => ctx.item.isArchived,
        onClick: (ctx) => ctx.onIncome?.(ctx.item),
    },
    {
        id: "expense",
        globalId: "pay",
        label: "Pagar",
        icon: ArrowUpRight,
        disabled: (ctx) => ctx.item.isArchived,
        onClick: (ctx) => ctx.onExpense?.(ctx.item),
    },
    {
        id: "transfer",
        label: "Transferir",
        icon: ArrowLeftRight,
        disabled: (ctx) => ctx.item.isArchived,
        onClick: (ctx) => ctx.onTransfer?.(ctx.item),
    },
];

export const WALLET_PROFILE_ACTIONS: WalletItemAction[] = [
    ...WALLET_PROFILE_SPECIFIC_ACTIONS,
    ...WALLET_LIST_ACTIONS.filter((action) => action.id !== WALLET_VIEW_ACTION_ID),
];
