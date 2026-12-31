"use client"

import * as React from "react"
import { useSelectedLayoutSegments } from "next/navigation"
import { PanelLeft } from "lucide-react"
import { SHELL_GROUP_CLASS } from "@/components/desktop-shell"
import { GlobalActionsDesktop, HEADER_BUTTON_CLASS, HEADER_LABEL_CLASS } from "@/components/global-actions"
import { Button } from "@/components/ui/button"
import { useSidebar } from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"
import { useHeaderContext } from "./context"
import { HeaderBreadcrumb } from "./header-breadcrumb"
import { buildTrail } from "./utils"

/**
 * Ignora o segundo clique de um clique duplo: o primeiro move o cabeçalho junto com o grupo, e o
 * segundo cairia no botão vizinho ou fecharia o que acabou de abrir. A moldura dos drawers também
 * escuta o clique no documento, por isso ele para aqui.
 */
function ignoreSecondClick(event: React.MouseEvent) {
  if (event.detail < 2) return
  event.preventDefault()
  event.stopPropagation()
  event.nativeEvent.stopImmediatePropagation()
}

/** Menu e nome da tela à esquerda, ações à direita, na mesma largura do grupo abaixo. */
export function HeaderDesktop() {
  const { routes, labels, isTitleInView } = useHeaderContext()
  // O endereço é o do drawer ou da janela por cima; os segmentos daqui são os da tela no centro.
  const contentPath = `/${useSelectedLayoutSegments().join("/")}`
  const trail = React.useMemo(() => buildTrail(routes, contentPath, labels), [routes, contentPath, labels])

  return (
    <div
      onClickCapture={ignoreSecondClick}
      className={cn(
        SHELL_GROUP_CLASS,
        "@container/header hidden h-full pr-6 pl-4 group-data-[drawer=open]/shell:pr-2 group-data-[menu=docked]/shell:pl-2 md:block"
      )}
    >
      <div className="flex h-full items-center gap-2">
        <MenuToggle />
        <HeaderBreadcrumb trail={trail} isSectionOnly={isTitleInView} className="min-w-0 flex-1" />
        <GlobalActionsDesktop />
      </div>
    </div>
  )
}

function MenuToggle() {
  const { open, toggleSidebar } = useSidebar()

  return (
    <Button
      data-slot="menu-toggle"
      variant="ghost"
      aria-expanded={open}
      aria-keyshortcuts="Control+B Meta+B"
      title={open ? "Esconder menu (Ctrl B)" : "Mostrar menu (Ctrl B)"}
      className={HEADER_BUTTON_CLASS}
      onClick={toggleSidebar}
    >
      <PanelLeft />
      <span className={HEADER_LABEL_CLASS}>Menu</span>
    </Button>
  )
}
