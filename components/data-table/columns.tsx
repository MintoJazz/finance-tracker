// components/data-table/columns.tsx
"use client"

import type { ColumnDef } from "@tanstack/react-table"
import { ActionsMenu } from "@/components/actions/menu"
import { SelectAllCheckbox, SelectRowCheckbox } from "./selection"
import type { DataTableRowAction } from "./types"

export function getSelectionColumn<TData>(): ColumnDef<TData, unknown> {
  return {
    id: "select",
    size: 40,
    meta: {
      className: "w-10 px-2",
    },
    header: ({ table }) => <SelectAllCheckbox table={table} />,
    cell: ({ row, table }) => (
      <SelectRowCheckbox row={row} label={table.options.meta?.getSelectionLabel?.(row.original)} />
    ),
    enableSorting: false,
    enableHiding: false,
  }
}

export function getActionsColumn<TData, TContext>(
  rowActions: DataTableRowAction<TData, TContext>[],
  actionContext: TContext
): ColumnDef<TData, unknown> {
  return {
    id: "actions",
    size: 50,
    meta: {
      className: "w-12 text-right",
    },
    header: () => <span className="sr-only">Ações</span>,
    cell: ({ row }) => {
      const ctx = {
        ...(actionContext as Record<string, unknown>),
        item: row.original,
      } as { item: TData } & TContext

      return (
        <div
          role="presentation"
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <ActionsMenu
            label="Ações"
            actions={rowActions}
            context={ctx}
          />
        </div>
      )
    },
    enableSorting: false,
    enableHiding: false,
  }
}
