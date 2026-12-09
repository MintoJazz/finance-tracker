import { Info, Receipt } from "lucide-react";
import type { MovementItemAction } from "./types";

export const MOVEMENT_LIST_ACTIONS: MovementItemAction[] = [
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
        hidden: (ctx) => !ctx.item.hasReceipt,
        onClick: (ctx) => ctx.onViewReceipt?.(ctx.item),
    },
];
