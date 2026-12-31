"use client";

import React from "react";
import { ColumnDef } from "@tanstack/react-table";
import { formatCivilDate } from "@/lib/formatters";
import type { MovementListItem } from "@/domain/movements/models/movement-list-item.schema";
import { StatementItemAvatar } from "../statement-item-avatar";
import { StatementItemAmount } from "../statement-item-amount";
import { StatementItemTitle } from "../statement-item-title";

/** Colunas do extrato: as mesmas para qualquer conta (DIR-FE-021). */
export const STATEMENT_COLUMNS: ColumnDef<MovementListItem, unknown>[] = [
    {
        id: "date",
        header: "Data",
        meta: { width: "6.5rem" },
        accessorKey: "date",
        cell: ({ row }) => (
            <span className="text-xs text-muted-foreground whitespace-nowrap">
                {formatCivilDate(row.original.date)}
            </span>
        ),
    },
    {
        id: "description",
        header: "Descrição",
        meta: { width: "auto" },
        accessorKey: "title",
        cell: ({ row }) => (
            <div className="flex items-center gap-3 min-w-0">
                <StatementItemAvatar item={row.original} size="md" className="shrink-0" />
                <StatementItemTitle item={row.original} />
            </div>
        ),
    },
    {
        id: "value",
        accessorKey: "amount",
        header: () => <div className="text-right">Valor</div>,
        meta: { width: "9.5rem" },
        cell: ({ row }) => (
            <div className="flex flex-col items-end">
                <StatementItemAmount item={row.original} />
                <span className="text-xs text-muted-foreground">{row.original.typeLabel}</span>
            </div>
        ),
    },
];
