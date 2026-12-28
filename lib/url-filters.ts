import type {
  Filter,
  FilterField,
  ResolvedFilter,
} from "@/types/url-filters.types"

/** Parâmetro da busca na URL, o mesmo em todas as listagens. */
export const SEARCH_PARAM = "q"

/** Aplica as mudanças à query string; valor vazio tira o parâmetro, e o que não foi citado fica. */
export function patchQuery(
  query: string,
  changes: Record<string, unknown>
): string {
  const params = new URLSearchParams(query)
  for (const [name, value] of Object.entries(changes)) {
    const text =
      value === undefined || value === null ? "" : String(value).trim()
    if (text) params.set(name, text)
    else params.delete(name)
  }
  return params.toString()
}

/** Avalia a declaração da tela contra os valores atuais. */
export function resolveFilters<TFilters>(
  filters: readonly Filter<TFilters>[],
  values: Partial<TFilters>,
  onChange: (name: string, value: unknown) => void
): ResolvedFilter[] {
  return filters.map((filter) => {
    const name = String(filter.name)
    const value = values[filter.name]
    const isActive = value !== undefined && value !== null && value !== ""

    // A união por campo garante o par valor/conteúdo na declaração; aqui o campo já é genérico.
    const display = filter.display as ((value: unknown) => string) | undefined
    const options = filter.options as ResolvedFilter["options"]
    const valueText = isActive
      ? (display?.(value) ??
        options?.find((option) => option.value === value)?.label)
      : undefined

    return {
      name,
      label: filter.label,
      icon: filter.icon,
      isActive,
      text: valueText ?? filter.label,
      value,
      onChange: (next) => onChange(name, next),
      options,
      allLabel: filter.allLabel ?? "Todos",
      children: filter.children as
        ((field: FilterField) => React.ReactNode) | undefined,
    }
  })
}
