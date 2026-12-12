export interface AdjacentGroup<T> {
  key: string
  items: T[]
}

/**
 * Agrupa itens vizinhos com a mesma chave, preservando a ordem recebida.
 * A ordem é do servidor: uma chave que reaparece depois de outra abre um grupo novo.
 */
export function groupAdjacent<T>(
  items: readonly T[],
  keyOf: (item: T) => string
): AdjacentGroup<T>[] {
  const groups: AdjacentGroup<T>[] = []
  for (const item of items) {
    const key = keyOf(item)
    const last = groups.at(-1)
    if (last && last.key === key) last.items.push(item)
    else groups.push({ key, items: [item] })
  }
  return groups
}
