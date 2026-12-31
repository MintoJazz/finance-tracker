"use client"

import type { ReactNode } from "react"
import { useRouteModal } from "@/hooks/use-route-modal"
import { SideDrawer } from "./side-drawer"

interface Props {
  title: string
  description?: string
  /** Endereço para onde fechar. Sem ele, volta para a tela anterior. */
  closeTo?: string
  children: ReactNode
}

/** `SideDrawer` de uma rota sem estado próprio: abre com ela e, ao fechar, sai dela. */
export function RouteSideDrawer({ closeTo, ...props }: Props) {
  const { isOpen, onClose, onOpenChangeComplete } = useRouteModal({ closeTo })

  return <SideDrawer isOpen={isOpen} onClose={onClose} onOpenChangeComplete={onOpenChangeComplete} {...props} />
}
