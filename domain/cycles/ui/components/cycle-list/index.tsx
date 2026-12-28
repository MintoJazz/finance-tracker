"use client";

import React from "react";
import { MobileList } from "@/components/mobile-list";
import { cn } from "@/lib/utils";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import type { CycleSelection } from "../../types/cycle-selection";
import { CycleListRow } from "./item";
import { CycleListEmpty } from "./empty";
import { CycleListSkeleton } from "../skeletons/cycle-list-skeleton";

export interface CycleListProps {
    items: CycleListItem[];
    isLoading?: boolean;
    hasFilters?: boolean;
    onClearFilters?: () => void;
    /** Toque na linha. As ações por ciclo são de quem usa a lista. */
    onSelectItem?: (item: CycleListItem) => void;
    /** Fora da seleção, o toque no ícone escolhe o ciclo; com ela ligada, a linha inteira marca. */
    selection?: CycleSelection;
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
    selection,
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
                    key={`${item.agreement?.type}_${item.agreement?.target.id}_${item.from}_${item.to}`}
                    item={item}
                    onSelect={onSelectItem ? () => onSelectItem(item) : undefined}
                    selection={selection}
                />
            ))}
        </MobileList>
    );
}

export default CycleList;
