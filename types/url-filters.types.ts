import type { ComponentType, ReactNode } from "react"

export type FilterIcon = ComponentType<{ className?: string }>

export interface FilterOption<TValue extends string = string> {
  value: TValue
  label: string
}

/** O que o conteúdo próprio de um filtro recebe. */
export interface FilterField<TValue = unknown> {
  value: TValue | undefined
  /** Aplica na hora; `undefined` tira o filtro. */
  onChange: (value: TValue | undefined) => void
  /** Fecha o popover (desktop) ou a gaveta da seção (mobile). */
  close: () => void
}

interface FilterBase<TName> {
  /** Campo do schema de filtros da tela e parâmetro da URL. */
  name: TName
  /** Tipo do filtro: texto da etiqueta enquanto ele não está ativo. */
  label: string
  /** Identifica o filtro também quando o texto da etiqueta vira o valor. */
  icon: FilterIcon
}

interface OptionsContent<TValue extends string> {
  options: readonly FilterOption<TValue>[]
  /** Texto da opção que tira o filtro (padrão: "Todos"). */
  allLabel?: string
  display?: never
  children?: never
}

interface CustomContent<TValue> {
  options?: never
  allLabel?: never
  /** Texto da etiqueta com o filtro ativo. */
  display: (value: TValue) => string
  children: (field: FilterField<TValue>) => ReactNode
}

type FilterFor<TName, TValue> = FilterBase<TName> &
  (
    | ([TValue] extends [string] ? OptionsContent<TValue> : never)
    | CustomContent<TValue>
  )

/**
 * Declaração de um filtro da tela. Traz uma lista de opções (`options`) ou o próprio conteúdo
 * (`children`), e cada filtro guarda um valor só.
 */
export type Filter<TFilters> = {
  [K in keyof TFilters]-?: FilterFor<K, NonNullable<TFilters[K]>>
}[keyof TFilters]

/** Filtro já avaliado contra os valores atuais, pronto para renderização. */
export interface ResolvedFilter {
  name: string
  label: string
  icon: FilterIcon
  isActive: boolean
  /** Texto da etiqueta: o valor atual ou, sem filtro, o tipo. */
  text: string
  value: unknown
  onChange: (value: unknown) => void
  options?: readonly FilterOption[]
  allLabel: string
  children?: (field: FilterField) => ReactNode
}

/** O que `useUrlFilters` entrega e as barras de filtros recebem. */
export interface FiltersControl {
  search: string | undefined
  onSearchChange: (search: string | undefined) => void
  filters: ResolvedFilter[]
  /** Filtros ativos, sem contar a busca. */
  activeCount: number
  /** Há busca ou filtro ativo. */
  hasAny: boolean
  /** Tira a busca e os filtros declarados; os outros parâmetros da URL ficam. */
  clear: () => void
}
