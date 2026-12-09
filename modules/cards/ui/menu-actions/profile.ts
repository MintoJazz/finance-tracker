import { CalendarClock, CreditCard, Receipt, SlidersHorizontal } from "lucide-react";
import { CARD_LIST_ACTIONS, CARD_VIEW_ACTION_ID } from "./list";
import type { CardItemAction } from "./types";

const CARD_PROFILE_SPECIFIC_ACTIONS: CardItemAction[] = [
    {
        id: "expense",
        label: "Comprar",
        icon: CreditCard,
        disabled: (ctx) => ctx.item.isArchived,
        onClick: (ctx) => ctx.onExpense?.(ctx.item),
    },
    {
        id: "pay-invoice",
        globalId: "pay",
        label: "Pagar",
        icon: Receipt,
        disabled: (ctx) => ctx.item.isArchived,
        onClick: (ctx) => ctx.onPayInvoice?.(ctx.item),
    },
    {
        id: "adjust-limit",
        label: "Limite",
        icon: SlidersHorizontal,
        disabled: (ctx) => ctx.item.isArchived,
        onClick: (ctx) => ctx.onAdjustLimit?.(ctx.item),
        hidden: (ctx) => !ctx.onAdjustLimit,
    },
    {
        id: "adjust-deadlines",
        label: "Prazos",
        icon: CalendarClock,
        disabled: (ctx) => ctx.item.isArchived,
        onClick: (ctx) => ctx.onAdjustDeadlines?.(ctx.item),
        hidden: (ctx) => !ctx.onAdjustDeadlines,
    },
];

export const CARD_PROFILE_ACTIONS: CardItemAction[] = [
    ...CARD_PROFILE_SPECIFIC_ACTIONS,
    ...CARD_LIST_ACTIONS.filter((action) => action.id !== CARD_VIEW_ACTION_ID),
];
