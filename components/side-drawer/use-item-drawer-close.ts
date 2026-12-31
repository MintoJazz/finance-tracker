"use client"

import { usePathname } from "next/navigation"
import { useModalHref } from "@/hooks/use-modal-href"
import { useContentSegment } from "./context"

interface Hrefs {
  list: string
  page: string
  panel: string
}

/**
 * Para onde fecha um drawer de ação sobre o item (editar, ajustar). Aninhado no painel, `undefined`:
 * volta para ele. Sozinho, fecha para a tela de fundo, que é a lista ou a página do item.
 */
export function useItemDrawerCloseTo({ list, page, panel }: Hrefs): string | undefined {
  const pathname = usePathname()
  const modalHref = useModalHref()
  const isOverList = useContentSegment() === null

  if (pathname.startsWith(`${panel}/`)) return undefined
  return modalHref(isOverList ? list : page)
}
