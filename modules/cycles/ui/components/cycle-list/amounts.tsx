import React from "react";
import { AmountSpan } from "@/components/amount-span";
import { formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { CycleListItem } from "@/modules/cycles/models/cycle-list-item.schema";
import { PAYMENT_LABELS, type CycleSettlementLabels } from "../../themes/cycle-status";

/**
 * Valor principal + valores secundários que se aplicam ao contexto.
 * Pago e transferido nunca se somam nem se confundem (DIR-DOM-036): cada um tem a própria linha.
 */
export function CycleAmounts({
    item,
    settlementLabels = PAYMENT_LABELS,
    className,
}: {
    item: CycleListItem;
    settlementLabels?: CycleSettlementLabels;
    className?: string;
}) {
    return (
        <div className={cn("flex flex-col items-end min-w-0", className)}>
            <AmountSpan
                className="text-right"
                amount={item.amount}
                isCancelled={item.status === "PROJECTED"}
            />
            {item.paid !== null && (
                <span className="truncate text-xs text-muted-foreground tabular-nums">
                    {settlementLabels.amount}: {formatMoney(item.paid)}
                </span>
            )}
            {item.transferred !== null && (
                <span className="truncate text-xs text-muted-foreground tabular-nums">
                    Transferido: {formatMoney(item.transferred)}
                </span>
            )}
        </div>
    );
}
