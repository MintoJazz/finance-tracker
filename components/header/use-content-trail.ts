"use client"

import { useMemo } from "react"
import { useSelectedLayoutSegments } from "next/navigation"
import { useHeaderContext } from "./context"
import type { Crumb } from "./types"
import { buildTrail } from "./utils"

/**
 * Caminho da tela no centro. O endereço pode ser o do drawer ou da janela por cima; os segmentos do
 * layout privado, onde este hook é chamado, são sempre os da tela.
 */
export function useContentTrail(): Crumb[] {
  const { routes, labels } = useHeaderContext()
  const contentPath = `/${useSelectedLayoutSegments().join("/")}`
  return useMemo(() => buildTrail(routes, contentPath, labels), [routes, contentPath, labels])
}
