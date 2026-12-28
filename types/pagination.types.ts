export interface PageRequest {
  page: number
  pageSize: number
}

export interface Page<T> {
  data: T[]
  /** Itens que passam na busca e nos filtros: é dele que sai `pageCount`. */
  total: number
  /** Itens da mesma lista sem busca nem filtros: o "y" da contagem "x de y". */
  unfilteredTotal: number
  pageIndex: number
  pageSize: number
  pageCount: number
}