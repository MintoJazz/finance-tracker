"use client"

import { useContentTrail } from "./use-content-trail"

/** Nome da tela atual (último item do caminho), o mesmo exibido no cabeçalho. */
export function useCurrentTitle(): string | null {
  return useContentTrail().at(-1)?.label || null
}
