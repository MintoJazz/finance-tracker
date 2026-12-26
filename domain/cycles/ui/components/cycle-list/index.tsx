"use client";

import React from "react";
import { MobileList } from "@/components/mobile-list";
import { cn } from "@/lib/utils";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CycleListRow } from "./item";
import { CycleListEmpty } from "./empty";
import { CycleListSkeleton } from "../skeletons/cycle-list-skeleton";
import type { CycleSettlementLabels } from "../../themes/cycle-status";

export interface CycleListProps {
    items: CycleListItem[];
    isLoading?: boolean;
    hasFilters?: boolean;
    onClearFilters?: () => void;
    /** Toque na linha. As ações por ciclo são de quem usa a lista. */
    onSelectItem?: (item: CycleListItem) => void;
    /** Ciclo escolhido, quando a lista é de seleção. */
    isSelected?: (item: CycleListItem) => boolean;
    /** Textos de quitação no vocabulário de quem usa. Padrão: "Paga" / "Pago". */
    settlementLabels?: CycleSettlementLabels;
    className?: string;
}

/**
 * Lista canônica de ciclos (mobile), alimentada só pelo `CycleListItem` (DIR-FE-022).
 * A linha é enxuta; o resumo completo do ciclo fica na `CycleItemActionsDrawer` aberta pelo toque (DIR-UX-011).
 */
export function CycleList({
    items,
    isLoading = false,
    hasFilters = false,
    onClearFilters,
    onSelectItem,
    isSelected,
    settlementLabels,
    className,
}: CycleListProps) {
    if (isLoading && items.length === 0) {
        return <CycleListSkeleton className={className} />;
    }

    if (items.length === 0) {
        return (
            <div className={cn("w-full px-4", className)}>
                <CycleListEmpty hasFilters={hasFilters} onClearFilters={onClearFilters} className="my-2" />
            </div>
        );
    }

    return (
        <MobileList className={className}>
            {items.map((item) => (
                <CycleListRow
                    key={`${item.from}_${item.to}`}
                    item={item}
                    settlementLabels={settlementLabels}
                    selected={isSelected?.(item)}
                    onSelect={onSelectItem ? () => onSelectItem(item) : undefined}
                />
            ))}
        </MobileList>
    );
}

export default CycleList;
