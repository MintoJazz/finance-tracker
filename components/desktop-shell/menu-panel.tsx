"use client"

import * as React from "react"
import { useSidebar } from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"
import { useDesktopShell } from "./context"

const KEEPS_MENU_OPEN = "[data-slot=menu-panel],[data-slot=menu-toggle],[role=menu]"

const isInside = (event: Event, selector: string) =>
  event.target instanceof Element && event.target.closest(selector) !== null

/** Menu do desktop: um painel igual aos drawers, do lado esquerdo do conteúdo. */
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
        className={cn(
          "absolute inset-y-2 left-2 flex w-[248px] flex-col overflow-hidden rounded-xl border bg-card text-card-foreground transition-[translate,opacity,visibility] duration-300 ease-out motion-reduce:transition-none",
          !open && "invisible -translate-x-6 opacity-0",
          isMenuOverlay && "shadow-lg"
        )}
      >
        {children}
      </div>
    </aside>
  )
}
