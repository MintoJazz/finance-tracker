import type { ColumnDef, Row, RowData } from "@tanstack/react-table"
import type { Action } from "@/types/actions.types"

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    className?: string
    headerClassName?: string
    cellClassName?: string
    width?: string | number
  }
}

export type DataTableRowAction<TData, TContext = unknown> = Action<
  { item: TData } & TContext
>

export interface DataTableProps<TData, TValue, TContext = unknown> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  showHeader?: boolean
  /** Classes da `<table>` (ex.: `table-fixed`, para respeitar as larguras das colunas). */
  tableClassName?: string
  filterColumn?: string
  filterPlaceholder?: string
  enableRowSelection?: boolean
  rowActions?: DataTableRowAction<TData, TContext>[]
  actionContext?: TContext
  pageSize?: number
  enablePagination?: boolean
  manualPagination?: boolean
  pageCount?: number
  pageIndex?: number
  onPageChange?: (page: number) => void
  onPageSizeChange?: (size: number) => void
  onRowSelectionChange?: (rows: Row<TData>[]) => void
  onRowClick?: (row: Row<TData>) => void
}
