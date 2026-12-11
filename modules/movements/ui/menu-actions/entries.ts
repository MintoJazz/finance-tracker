import { Info, RotateCcw } from "lucide-react";
import type { StatementItemAction } from "./types";

export const STATEMENT_ITEM_ACTIONS: StatementItemAction[] = [
    {
        id: "view-details",
        label: "Ver detalhes",
        icon: Info,
        onClick: (ctx) => ctx.onViewDetails?.(ctx.item),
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
