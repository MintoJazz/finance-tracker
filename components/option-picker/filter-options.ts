export interface PickerOption {
  id: string | number
  label: string
  detail?: string
  /** Texto curto na ponta direita. */
  extra?: string
  icon?: string | null
  color?: string | null
  /** Outras palavras que também encontram a opção. */
  keywords?: readonly string[]
  /** Escolher leva a outra lista, no mesmo lugar, em vez de fechar. */
  opensMore?: boolean
}

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()

/** As opções que batem com a busca, sem acento nem maiúscula. */
export function filterOptions(options: readonly PickerOption[], query: string): PickerOption[] {
  const text = normalize(query)
  return options.filter(({ label, detail = "", keywords = [] }) => [label, detail, ...keywords].some((value) => normalize(value).includes(text)))
}

/** Dá para criar o que foi digitado quando nenhuma opção já tem esse nome. */
export const canCreate = (options: readonly PickerOption[], query: string) =>
  normalize(query) !== "" && !options.some(({ label }) => normalize(label) === normalize(query))
