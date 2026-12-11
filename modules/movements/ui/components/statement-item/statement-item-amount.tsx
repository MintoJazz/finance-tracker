import React from "react";
import { formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { MovementListItem } from "@/modules/movements/models/movement-list-item.schema";
import { resolveAmountAppearance } from "../../themes/statement-item";

interface StatementItemAmountProps {
    item: Pick<MovementListItem, "amount" | "effect" | "favorable" | "isReversed">;
    className?: string;
}

export function StatementItemAmount({ item, className }: StatementItemAmountProps) {
    const { prefix, className: toneClassName } = resolveAmountAppearance(item);

    return (
        <span
            className={cn(
                "font-medium font-mono tabular-nums text-sm whitespace-nowrap",
                toneClassName,
                item.isReversed && "line-through opacity-50 text-muted-foreground",
                className
            )}
        >
            {prefix}
            {formatMoney(item.amount)}
        </span>
    );
}
