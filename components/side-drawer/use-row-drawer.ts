"use client"

import { useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useModalHref } from "@/hooks/use-modal-href"
import { useUnsavedGuard } from "./context"

interface Options<TItem> {
  items: readonly TItem[]
  /** Identifica a linha entre as da lista. Função fora do componente. */
  getKey: (item: TItem) => string | number
  /** Endereço da página. Abaixo dele ficam as rotas que também abrem ao lado (editar, ajustar). */
  basePath: string
}

/**
 * Detalhe de uma linha ao lado da lista, sem rota própria. O item vem sempre da lista atual, então
 * acompanha o que mudar nela e fecha se a linha sair. Não se empilha com as rotas da página: um troca o outro.
 */
export function useRowDrawer<TItem>({ items, getKey, basePath }: Options<TItem>) {
  const router = useRouter()
  const modalHref = useModalHref()
  const guard = useUnsavedGuard()
  const hasRouteDrawer = usePathname().startsWith(`${basePath}/`)

  const [openKey, setOpenKey] = useState<string | number | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [hadRouteDrawer, setHadRouteDrawer] = useState(hasRouteDrawer)

  const found = openKey === null ? undefined : items.find((item) => getKey(item) === openKey)
  const routeOpened = hasRouteDrawer && !hadRouteDrawer

  if (hasRouteDrawer !== hadRouteDrawer) setHadRouteDrawer(hasRouteDrawer)
  if (openKey !== null && (routeOpened || !found)) {
    setOpenKey(null)
    setIsOpen(false)
  }

  const onOpen = (item: TItem) =>
    guard(() => {
      // A linha só aparece quando a rota de drawer sai.
      if (hasRouteDrawer) router.replace(modalHref(basePath), { scroll: false })
      setOpenKey(getKey(item))
      setIsOpen(true)
    })

  return {
    /** Continua preenchido enquanto o drawer fecha. */
    item: hasRouteDrawer ? undefined : found,
    /** Chave do React: outra linha monta outro drawer, com a animação de troca. */
    key: openKey,
    isOpen,
    onOpen,
    onClose: () => setIsOpen(false),
    isRowOpen: (item: TItem) => isOpen && !hasRouteDrawer && getKey(item) === openKey,
  }
}
