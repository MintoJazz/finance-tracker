import type { FilterBadgeOption } from "@/components/filter-badges-carousel"
import type { ResolvedFilter } from "@/types/url-filters.types"

/** Nome acessível da etiqueta: o tipo e, com o filtro ativo, o valor. */
export const filterAriaLabel = ({ label, text, isActive }: ResolvedFilter) =>
  isActive ? `${label}: ${text}` : label

/** O ícone é sempre o do filtro; o texto é o tipo ou, com o filtro ativo, o valor atual e o "x". */
export function toFilterBadge(
  filter: ResolvedFilter
): Omit<FilterBadgeOption, "key"> {
  return {
    icon: filter.icon,
    label: <span className="block max-w-44 truncate">{filter.text}</span>,
    variant: filter.isActive ? "secondary" : "outline",
    onRemove: filter.isActive ? () => filter.onChange(undefined) : undefined,
    removeAriaLabel: `Remover filtro ${filter.text}`,
  }
}
