import React from "react";
import { AmountSpan } from "@/components/amount-span";
import { formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CYCLE_SETTLEMENT_LABELS, resolveCycleAmountTone, resolveCycleMainAmount } from "../../themes/cycle-status";

/** Valor em destaque, na cor da direção: no ciclo pago em parte, o que falta. */
export function CycleAmount({ item, className }: { item: CycleListItem; className?: string }) {
    const tone = resolveCycleAmountTone(item);
    return (
        <AmountSpan
            className={className}
            amount={resolveCycleMainAmount(item).amount}
            isPositive={tone === "success"}
            isNegative={tone === "danger"}
            isCancelled={tone === "muted"}
        />
    );
}

/**
 * Valor em destaque + valores secundários que se aplicam ao contexto.
 * Pago e transferido nunca se somam nem se confundem (DIR-DOM-036): cada um tem a própria linha.
 */
export function CycleAmounts({
    item,
    className,
}: {
    item: CycleListItem;
    className?: string;
}) {
    const { total } = resolveCycleMainAmount(item);
    return (
        <div className={cn("flex flex-col items-end min-w-0", className)}>
            <CycleAmount item={item} className="text-right" />
            {total !== null && (
                <span className="truncate text-xs text-muted-foreground tabular-nums">de {formatMoney(total)}</span>
            )}
            {item.paid !== null && item.amount !== null && (
                <span className="truncate text-xs text-muted-foreground tabular-nums">
                    {CYCLE_SETTLEMENT_LABELS[item.direction].amount}: {formatMoney(item.paid)}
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
