"use client";

import React from "react";
import { cn } from "@/lib/utils";
import type { MovementListItem } from "@/modules/movements/models/movement-list-item.schema";
import { MobileList, MobileListSection } from "@/components/mobile-list";
import { groupAdjacent } from "@/lib/group-adjacent";
import { formatCivilDateLabel } from "@/lib/formatters";
import { StatementListItem } from "./item";
import { MovementList } from "../movement-list";
import { MovementListSkeleton } from "../skeletons/movement-list-skeleton";
import { Button } from "@/components/ui/button";
import { Inbox } from "lucide-react";

export interface StatementListProps {
    items: MovementListItem[];
    isLoading?: boolean;
    isLoadingMore?: boolean;
    hasMore?: boolean;
    hasFilters?: boolean;
    onClearFilters?: () => void;
    sentinelRef?: (node: HTMLDivElement | null) => void;
    onSelectItem?: (item: MovementListItem) => void;
    className?: string;
    emptyTitle?: string;
    emptyDescription?: string;
}

export function StatementList({
    items,
    isLoading = false,
    isLoadingMore = false,
    hasMore = false,
    hasFilters = false,
    onClearFilters,
    sentinelRef,
    onSelectItem,
    className,
    emptyTitle = "Nenhum lançamento encontrado",
    emptyDescription,
}: StatementListProps) {
    if (isLoading && items.length === 0) {
        return <MovementListSkeleton />;
    }

    if (items.length === 0) {
        return (
            <div
                className={cn(
                    "flex flex-col items-center justify-center p-8 text-center rounded-xl border border-dashed border-border/70 bg-card/40 my-2",
                    className
                )}
            >
                <div className="flex size-12 items-center justify-center rounded-full bg-muted/60 text-muted-foreground mb-3">
                    <Inbox className="size-6" />
                </div>
                <h4 className="text-sm font-semibold text-foreground mb-1">
                    {emptyTitle}
                </h4>
                <p className="text-xs text-muted-foreground max-w-xs mb-4">
                    {emptyDescription ||
                        (hasFilters
                            ? "Nenhum lançamento corresponde aos filtros ativos."
                            : "Não há movimentações registradas neste período.")}
                </p>
                {hasFilters && onClearFilters && (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={onClearFilters}
                        className="text-xs"
                    >
                        Limpar filtros
                    </Button>
                )}
            </div>
        );
    }

    return (
        <MovementList className={cn("w-full flex flex-col", className)}>
            {/* A data sai da linha e vira cabeçalho do dia; a ordem é a do servidor. */}
            <MobileList>
                {groupAdjacent(items, (item) => item.date).map((group) => (
                    <React.Fragment key={`${group.key}-${group.items[0].id}`}>
                        <MobileListSection>{formatCivilDateLabel(group.key)}</MobileListSection>
                        {group.items.map((item) => (
                            <StatementListItem
                                key={item.id}
                                item={item}
                                onSelect={onSelectItem ? () => onSelectItem(item) : undefined}
                            />
                        ))}
                    </React.Fragment>
                ))}
            </MobileList>

            <MovementList.Sentinel
                hasMore={hasMore}
                isLoadingMore={isLoadingMore}
                sentinelRef={sentinelRef}
                loadingMessage="Carregando mais lançamentos..."
                allLoadedMessage="Todos os lançamentos foram carregados"
            />
        </MovementList>
    );
}

export default StatementList;

