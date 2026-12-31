"use client";

import React, { useMemo } from "react";
import { DataTable, type DataTableRowAction } from "@/components/data-table";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { cn } from "@/lib/utils";
import { CycleListEmpty } from "../cycle-list/empty";
import { CycleTableSkeleton } from "../skeletons/cycle-table-skeleton";
import type { CycleSelection } from "../../types/cycle-selection";
import { createCycleColumns } from "./columns";

export interface CycleTableProps<TContext = unknown> {
    items: CycleListItem[];
    isLoading?: boolean;
    /** Ações por ciclo, de quem usa a tabela. */
    rowActions?: DataTableRowAction<CycleListItem, TContext>[];
    actionContext?: TContext;
    onSelectItem?: (item: CycleListItem) => void;
    /** Ciclo aberto ao lado da tabela, que fica destacado nela. */
    isRowActive?: (item: CycleListItem) => boolean;
    /** Mostra as caixas de seleção, sempre visíveis. O clique na linha continua sendo o de `onSelectItem`. */
    selection?: CycleSelection;
    hasFilters?: boolean;
    onClearFilters?: () => void;
    /** Cabeçalho da coluna do título, no vocabulário de quem usa (ex.: "Parcela"). Padrão: "Ciclo". */
    titleHeader?: string;
    className?: string;
}

/** Tabela canônica de ciclos (desktop), alimentada só pelo `CycleListItem` (DIR-FE-022). */
export function CycleTable<TContext = unknown>({
    items,
    isLoading = false,
    rowActions,
    actionContext,
    onSelectItem,
    isRowActive,
    selection,
    hasFilters = false,
    onClearFilters,
    titleHeader,
    className,
}: CycleTableProps<TContext>) {
    const columns = useMemo(() => createCycleColumns(titleHeader), [titleHeader]);

    if (isLoading && items.length === 0) {
        return <CycleTableSkeleton className={className} />;
    }

    if (items.length === 0) {
        return (
            <CycleListEmpty hasFilters={hasFilters} onClearFilters={onClearFilters} className={className} />
        );
    }

    return (
        <div className={cn("relative", className)} aria-busy={isLoading}>
            {isLoading && (
                <div className="absolute inset-0 bg-background/50 backdrop-blur-[1px] z-10 flex items-center justify-center transition-all">
                    <span className="text-xs text-muted-foreground animate-pulse">
                        Atualizando ciclos...
                    </span>
                </div>
            )}
            <DataTable
                data={items}
                columns={columns}
                rowActions={rowActions}
                actionContext={actionContext}
                rowSelection={
                    selection
                        ? { ...selection, getLabel: (item) => `Selecionar ${item.title}` }
                        : undefined
                }
                showHeader={false}
                tableClassName="table-fixed min-w-[540px]"
                enablePagination={false}
                isRowActive={isRowActive}
                onRowClick={onSelectItem ? (row) => onSelectItem(row.original) : undefined}
            />
        </div>
    );
}

export default CycleTable;
