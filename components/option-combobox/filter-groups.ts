export interface ComboboxOption {
  id: string | number
  label: string
  icon?: string | null
  color?: string | null
}

export interface ComboboxOptionGroup {
  label: string
  items: readonly ComboboxOption[]
}

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()

/** As opções que batem com a busca, sem acento nem maiúscula. O nome do grupo também encontra o grupo inteiro. */
export function filterGroups(groups: readonly ComboboxOptionGroup[], query: string): ComboboxOptionGroup[] {
  const text = normalize(query)
  const matches = (value: string) => normalize(value).includes(text)
  return groups
    .map((group) => ({
      ...group,
      items: matches(group.label) ? group.items : group.items.filter(({ label }) => matches(label)),
    }))
    .filter(({ items }) => items.length > 0)
}
