import type { FilterBadgesCount } from "@/components/filter-badges-carousel"
import type { FiltersControl } from "@/types/url-filters.types"

export interface FilterBarProps extends FiltersControl {
  searchPlaceholder?: string
  /** Itens que passam nos filtros e total sem eles, ao lado das etiquetas (mobile). */
  count?: FilterBadgesCount
  className?: string
}
