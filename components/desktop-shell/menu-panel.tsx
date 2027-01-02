"use client"

import * as React from "react"
import { useSidebar } from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"
import { useDesktopShell } from "./context"

const KEEPS_MENU_OPEN = "[data-slot=menu-panel],[data-slot=menu-toggle],[role=menu]"

const CLOSED_CLASS = "invisible -translate-x-6 opacity-0"

const isInside = (event: Event, selector: string) =>
  event.target instanceof Element && event.target.closest(selector) !== null

/** Menu do desktop: um painel igual aos drawers, do lado esquerdo do conteúdo ou, sem largura, por cima dele (na faixa `compact`, solto na borda da janela). */
export function MenuPanel({ children }: { children: React.ReactNode }) {
  const { open } = useSidebar()
  const { isMenuOverlay, closeMenuOverlay } = useDesktopShell()

  // Por cima do conteúdo, o menu sai ao clicar fora ou com Escape, sem fechar o drawer junto.
  React.useEffect(() => {
    if (!isMenuOverlay) return
    const onPointerDown = (event: PointerEvent) => {
      if (!isInside(event, KEEPS_MENU_OPEN)) closeMenuOverlay()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || isInside(event, "[role=menu]")) return
      event.stopPropagation()
      closeMenuOverlay()
    }
    window.addEventListener("pointerdown", onPointerDown, true)
    window.addEventListener("keydown", onKeyDown, true)
    return () => {
      window.removeEventListener("pointerdown", onPointerDown, true)
      window.removeEventListener("keydown", onKeyDown, true)
    }
  }, [isMenuOverlay, closeMenuOverlay])

  return (
    <aside
      aria-label="Menu"
      inert={!open}
      className="sticky top-(--app-header-height) z-[15] hidden h-[calc(100svh-var(--app-header-height))] w-(--shell-menu) shrink-0 transition-[width] duration-300 ease-out motion-reduce:transition-none md:block"
    >
      <div
        data-slot="menu-panel"
        onClick={(event) => {
          if (isMenuOverlay && isInside(event.nativeEvent, "a[href]")) closeMenuOverlay()
        }}
        className={cn(
          "absolute inset-y-2 left-2 max-[76rem]:fixed max-[76rem]:top-[calc(var(--app-header-height)+0.5rem)] flex w-[248px] flex-col overflow-hidden rounded-xl border bg-card text-card-foreground transition-[translate,opacity,visibility] duration-300 ease-out motion-reduce:transition-none",
          !open && CLOSED_CLASS,
          // O servidor não sabe a largura: sem isto, o menu piscaria aberto na carga em tela intermediária.
          isMenuOverlay ? "shadow-lg" : "max-[76rem]:invisible max-[76rem]:-translate-x-6 max-[76rem]:opacity-0"
        )}
      >
        {children}
      </div>
    </aside>
  )
}
