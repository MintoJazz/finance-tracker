"use client";

import React from "react";
import { DataTable, type DataTableRowAction } from "@/components/data-table";
import type { CycleListItem } from "@/modules/cycles/models/cycle-list-item.schema";
import { CycleListEmpty } from "../cycle-list/empty";
import { CYCLE_COLUMNS } from "./columns";

export interface CycleTableProps<TContext = unknown> {
    items: CycleListItem[];
    /** Ações por ciclo, de quem usa a tabela. */
    rowActions?: DataTableRowAction<CycleListItem, TContext>[];
    actionContext?: TContext;
    onSelectItem?: (item: CycleListItem) => void;
    hasFilters?: boolean;
    onClearFilters?: () => void;
    className?: string;
}

/** Tabela canônica de ciclos (desktop), alimentada só pelo `CycleListItem` (DIR-FE-022). */
export function CycleTable<TContext = unknown>({
    items,
    rowActions,
    actionContext,
    onSelectItem,
    hasFilters = false,
    onClearFilters,
    className,
}: CycleTableProps<TContext>) {
    if (items.length === 0) {
        return (
            <CycleListEmpty hasFilters={hasFilters} onClearFilters={onClearFilters} className={className} />
        );
    }

    return (
        <DataTable
            data={items}
            columns={CYCLE_COLUMNS}
            rowActions={rowActions}
            actionContext={actionContext}
            showHeader={false}
            enablePagination={false}
            onRowClick={onSelectItem ? (row) => onSelectItem(row.original) : undefined}
        />
    );
}

export default CycleTable;
