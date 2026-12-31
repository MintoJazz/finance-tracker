"use client"

import type { ReactNode } from "react"
import { useModalHref } from "@/hooks/use-modal-href"
import { useRouteModal } from "@/hooks/use-route-modal"
import { SideDrawer } from "./side-drawer"

interface Props {
  title: string
  description?: string
  /** Endereço para onde fechar, com a busca atual. Sem ele, volta para a tela anterior. */
  closeTo?: string
  children: ReactNode
}

/** `SideDrawer` de uma rota sem estado próprio: abre com ela e, ao fechar, sai dela. */
export function RouteSideDrawer({ closeTo, ...props }: Props) {
  const modalHref = useModalHref()
  const { isOpen, onClose, onOpenChangeComplete } = useRouteModal({ closeTo: closeTo && modalHref(closeTo) })

  return <SideDrawer isOpen={isOpen} onClose={onClose} onOpenChangeComplete={onOpenChangeComplete} {...props} />
}
