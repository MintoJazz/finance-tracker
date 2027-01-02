"use client"

import * as React from "react"
import { useSelectedLayoutSegment } from "next/navigation"
import { useDesktopShell } from "@/components/desktop-shell"
import { cn } from "@/lib/utils"
import { SideDrawerFrameContext } from "./context"
import { DiscardDialog } from "./discard-dialog"
import { useIsCovered, usePublishFrame } from "./overlay"
import { useNavigationGuard } from "./use-navigation-guard"

const NO_PATHS: readonly string[] = []

interface Props {
  children: React.ReactNode
  /** Slot de rotas que abrem como drawer. A tela que guarda o drawer em estado não tem. */
  drawers?: React.ReactNode
  /** Caminhos que abrem por cima da tela, sem fechar o drawer. Constante fora do componente. */
  keepOpenPaths?: readonly string[]
}

/**
 * Moldura do desktop: conteúdo no centro e drawers laterais ancorados nele, dividindo o espaço.
 * Na faixa `compact` (`useBreakpoint`), o drawer flutua sobre o conteúdo, na borda da janela.
 * Em tela estreita não muda o layout.
 */
export function SideDrawerFrame({ children, drawers, keepOpenPaths = NO_PATHS }: Props) {
  const [container, setContainer] = React.useState<HTMLElement | null>(null)
  const { hasDrawer } = useDesktopShell()
  const isCovered = useIsCovered()
  const { registerUnsaved, guard, over, isRepeated, dialog } = useNavigationGuard({ keepOpenPaths })
  const contentSegment = useSelectedLayoutSegment()

  const value = React.useMemo(
    () => ({ container, contentSegment, registerUnsaved, guard, over, isRepeated, isCovered }),
    [container, contentSegment, registerUnsaved, guard, over, isRepeated, isCovered]
  )
  usePublishFrame(value)

  return (
    <SideDrawerFrameContext.Provider value={value}>
      <div data-slot="side-drawer-frame" className="md:overflow-x-clip">
        <div className="md:flex md:justify-center">
          <div
            className={cn(
              "min-w-0 md:max-w-full md:flex-1",
              hasDrawer && "min-[76rem]:max-w-[816px]"
            )}
          >
            {children}
          </div>
          <div
            ref={setContainer}
            data-slot="side-drawer-container"
            className={cn(
              "z-10 md:sticky md:top-(--app-header-height) md:h-[calc(100svh-var(--app-header-height))] md:w-0 md:shrink-0 md:transition-[width] md:duration-300 md:ease-out motion-reduce:transition-none",
              hasDrawer && "min-[76rem]:w-[380px]"
            )}
          />
        </div>
      </div>
      {drawers}
      <DiscardDialog {...dialog} />
    </SideDrawerFrameContext.Provider>
  )
}
