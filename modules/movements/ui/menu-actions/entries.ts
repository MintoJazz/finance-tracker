import { Info, Receipt, RotateCcw } from "lucide-react";
import type { MovementEntryItemAction } from "./types";

export const MOVEMENT_ENTRY_ACTIONS: MovementEntryItemAction[] = [
    {
        id: "view-details",
        label: "Ver detalhes",
        icon: Info,
        onClick: (ctx) => ctx.onViewDetails?.(ctx.item),
    },
    {
        id: "view-receipt",
        label: "Ver comprovante",
        icon: Receipt,
        hidden: (ctx) => !ctx.item.hasAttachment,
        onClick: (ctx) => ctx.onViewReceipt?.(ctx.item),
    },
    {
        id: "reverse",
        label: "Estornar lançamento",
        icon: RotateCcw,
        variant: "destructive",
        hidden: (ctx) => !ctx.onReverse || ctx.item.isReversed,
        onClick: (ctx) => ctx.onReverse?.(ctx.item),
    },
];
