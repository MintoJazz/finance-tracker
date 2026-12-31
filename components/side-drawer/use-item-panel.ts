"use client"

import { useCallback } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useModalHref } from "@/hooks/use-modal-href"
import { useIsRepeatedNavigation, useUnsavedGuard } from "./context"

interface Options {
  /** Endereço da lista. Constante fora do componente. */
  listHref: string
  /** Endereço do painel de um item. Função fora do componente. */
  panelHref: (id: number) => string
}

/** Painel do item ao lado da lista: abre, troca de item e diz qual linha está aberta. */
export function useItemPanel({ listHref, panelHref }: Options) {
  const router = useRouter()
  const pathname = usePathname()
  const modalHref = useModalHref()
  const guard = useUnsavedGuard()
  const isRepeated = useIsRepeatedNavigation()

  const openPanel = useCallback(
    (item: { id: number }) => {
      if (pathname === panelHref(item.id)) return
      const href = modalHref(panelHref(item.id))
      // Com outro drawer aberto, o item toma o lugar dele, também no histórico.
      const navigate = pathname === listHref ? router.push : router.replace
      guard(() => {
        if (!isRepeated(href)) navigate(href)
      })
    },
    [pathname, router, modalHref, guard, isRepeated, listHref, panelHref]
  )

  const isInPanel = useCallback(
    (item: { id: number }) => {
      const href = panelHref(item.id)
      return pathname === href || pathname.startsWith(`${href}/`)
    },
    [pathname, panelHref]
  )

  return { openPanel, isInPanel }
}
