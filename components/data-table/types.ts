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

  interface TableMeta<TData extends RowData> {
    getSelectionLabel?: (item: TData) => string
  }
}

export type DataTableRowAction<TData, TContext = unknown> = Action<
  { item: TData } & TContext
>

/** Seleção controlada por quem usa a tabela: a escolha pode passar por mais de uma tabela. */
export interface DataTableRowSelection<TData> {
  isSelected: (item: TData) => boolean
  /** Linhas que podem ser marcadas. Padrão: todas. */
  isSelectable?: (item: TData) => boolean
  /** Só as linhas que mudaram: uma, ou várias pela caixa do cabeçalho. */
  onChange: (items: TData[], selected: boolean) => void
  /** Texto da caixa de cada linha para leitores de tela. */
  getLabel?: (item: TData) => string
}

export interface DataTableProps<TData, TValue, TContext = unknown> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  showHeader?: boolean
  /** Classes da `<table>` (ex.: `table-fixed`, para respeitar as larguras das colunas). */
  tableClassName?: string
  filterColumn?: string
  filterPlaceholder?: string
  /** Quando presente, mostra as caixas de seleção. Sem `onRowClick`, o clique na linha também marca. */
  rowSelection?: DataTableRowSelection<TData>
  rowActions?: DataTableRowAction<TData, TContext>[]
  actionContext?: TContext
  pageSize?: number
  enablePagination?: boolean
  manualPagination?: boolean
  pageCount?: number
  pageIndex?: number
  onPageChange?: (page: number) => void
  onPageSizeChange?: (size: number) => void
  onRowClick?: (row: Row<TData>) => void
  /** Linha cujo item está aberto ao lado da tabela. */
  isRowActive?: (item: TData) => boolean
}
