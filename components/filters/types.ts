import type { FilterBadgesCount } from "@/components/filter-badges-carousel"
import type { FiltersControl } from "@/types/url-filters.types"

export interface FilterBarProps extends FiltersControl {
  searchPlaceholder?: string
  /** Itens na tela e total sem busca nem filtros, ao lado das etiquetas (mobile). */
  count?: FilterBadgesCount
  className?: string
}
