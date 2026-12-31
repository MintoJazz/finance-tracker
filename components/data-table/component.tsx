"use client"

import * as React from "react"
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnFiltersState,
  type PaginationState,
  type RowSelectionState,
  type SortingState,
  type Updater,
  type VisibilityState,
} from "@tanstack/react-table"

import { cn } from "cn"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { DataTablePagination } from "./pagination"
import { DataTableViewOptions } from "./view-options"
import type { DataTableProps } from "./types"
import { useDataTableColumns } from "./hook"
import { diffRowSelection } from "./utils"

export function DataTable<TData, TValue, TContext = unknown>({
  columns: userColumns,
  data,
  showHeader = true,
  tableClassName,
  filterColumn,
  filterPlaceholder = "Filtrar...",
  rowSelection,
  rowActions,
  actionContext,
  pageSize = 10,
  enablePagination = true,
  manualPagination = false,
  pageCount,
  pageIndex,
  onPageChange,
  onPageSizeChange,
  onRowClick,
  isRowActive,
}: DataTableProps<TData, TValue, TContext>) {
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({})
  const [localPagination, setLocalPagination] = React.useState<PaginationState>({
    pageIndex: pageIndex ?? 0,
    pageSize,
  })

  const paginationState: PaginationState =
    manualPagination && pageIndex !== undefined
      ? { pageIndex, pageSize }
      : localPagination

  const handlePaginationChange = (updater: Updater<PaginationState>) => {
    const next = typeof updater === "function" ? updater(paginationState) : updater

    if (manualPagination) {
      if (next.pageIndex !== pageIndex) onPageChange?.(next.pageIndex)
      if (next.pageSize !== pageSize) onPageSizeChange?.(next.pageSize)
    } else {
      setLocalPagination(next)
    }
  }

  const canSelect = (item: TData) => rowSelection?.isSelectable?.(item) ?? true

  // A linha é identificada pela posição em `data`, o id padrão da tabela
  const rowSelectionState: RowSelectionState = {}
  if (rowSelection) {
    data.forEach((item, index) => {
      if (canSelect(item) && rowSelection.isSelected(item)) rowSelectionState[index] = true
    })
  }

  const handleRowSelectionChange = (updater: Updater<RowSelectionState>) => {
    const next = typeof updater === "function" ? updater(rowSelectionState) : updater
    const { added, removed } = diffRowSelection(rowSelectionState, next)
    const toItems = (ids: string[]) => ids.map((id) => data[Number(id)])

    if (added.length) rowSelection?.onChange(toItems(added), true)
    if (removed.length) rowSelection?.onChange(toItems(removed), false)
  }

  // Coluna usada no filtro: a informada ou a primeira com id ou accessorKey
  const activeFilterColumn = React.useMemo(() => {
    if (filterColumn) return filterColumn
    const first = userColumns.find(
      (col) =>
        ("id" in col && typeof col.id === "string") ||
        ("accessorKey" in col && typeof col.accessorKey === "string")
    ) as { id?: string; accessorKey?: string } | undefined
    return first?.id ?? first?.accessorKey ?? ""
  }, [filterColumn, userColumns])

  const columns = useDataTableColumns<TData, TValue, TContext>({
    columns: userColumns,
    enableRowSelection: Boolean(rowSelection),
    rowActions,
    actionContext,
  })

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel:
      enablePagination && !manualPagination ? getPaginationRowModel() : undefined,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: handleRowSelectionChange,
    onPaginationChange: handlePaginationChange,
    enableRowSelection: rowSelection ? (row) => canSelect(row.original) : false,
    meta: { getSelectionLabel: rowSelection?.getLabel },
    manualPagination,
    pageCount: manualPagination ? pageCount : undefined,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection: rowSelectionState,
      pagination: paginationState,
    },
  })

  const filterCol =
    showHeader && activeFilterColumn ? table.getColumn(activeFilterColumn) : undefined

  return (
    <div className="w-full space-y-2">
      {showHeader && (
        <div className="flex h-8 items-center gap-2 py-2 text-sm">
          {filterCol && (
            <Input
              placeholder={filterPlaceholder}
              value={(filterCol.getFilterValue() as string) ?? ""}
              onChange={(e) => filterCol.setFilterValue(e.target.value)}
              className="h-8 max-w-sm"
            />
          )}
          <DataTableViewOptions table={table} />
        </div>
      )}

      <div className="overflow-x-auto rounded-md border">
        <Table className={tableClassName}>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const meta = header.column.columnDef.meta
                  const size = meta?.width ?? header.column.columnDef.size
                  const minSize = header.column.columnDef.minSize
                  const maxSize = header.column.columnDef.maxSize

                  return (
                    <TableHead
                      key={header.id}
                      className={cn(meta?.className, meta?.headerClassName)}
                      style={{
                        width: size !== undefined ? (typeof size === "number" ? `${size}px` : size) : undefined,
                        minWidth: minSize !== undefined ? (typeof minSize === "number" ? `${minSize}px` : minSize) : undefined,
                        maxWidth: maxSize !== undefined ? (typeof maxSize === "number" ? `${maxSize}px` : maxSize) : undefined,
                      }}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  aria-current={isRowActive?.(row.original) || undefined}
                  onClick={(e) => {
                    if (!e.currentTarget.contains(e.target as Node)) return
                    if (onRowClick) onRowClick(row)
                    else if (row.getCanSelect()) row.toggleSelected()
                  }}
                  className={cn(
                    (onRowClick || row.getCanSelect()) && "cursor-pointer hover:bg-muted/50",
                    "aria-current:bg-muted aria-current:shadow-[inset_3px_0_0_var(--foreground)]"
                  )}
                >
                  {row.getVisibleCells().map((cell) => {
                    const meta = cell.column.columnDef.meta
                    const size = meta?.width ?? cell.column.columnDef.size
                    const minSize = cell.column.columnDef.minSize
                    const maxSize = cell.column.columnDef.maxSize

                    return (
                      <TableCell
                        key={cell.id}
                        className={cn(meta?.className, meta?.cellClassName)}
                        style={{
                          width: size !== undefined ? (typeof size === "number" ? `${size}px` : size) : undefined,
                          minWidth: minSize !== undefined ? (typeof minSize === "number" ? `${minSize}px` : minSize) : undefined,
                          maxWidth: maxSize !== undefined ? (typeof maxSize === "number" ? `${maxSize}px` : maxSize) : undefined,
                        }}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  Nenhum resultado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {enablePagination && <DataTablePagination table={table} />}
    </div>
  )
}