"use client"

import * as React from "react"
import { useSelectedLayoutSegment } from "next/navigation"
import { useSidebar } from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"
import { SideDrawerFrameContext } from "./context"
import { DiscardDialog } from "./discard-dialog"
import { useNavigationGuard } from "./use-navigation-guard"

/** Largura em que conteúdo (540px) e drawer (380px) cabem lado a lado. A mesma do `@[920px]` abaixo. */
const SIDE_BY_SIDE_MIN_WIDTH = 920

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
 * Sem largura para os dois, o menu se esconde; se ainda não couber, o drawer fica sobre o conteúdo.
 * Em tela estreita não muda o layout.
 */
export function SideDrawerFrame({ children, drawers, keepOpenPaths = NO_PATHS }: Props) {
  const [container, setContainer] = React.useState<HTMLElement | null>(null)
  const [openCount, setOpenCount] = React.useState(0)
  const { registerUnsaved, guard, isRepeated, dialog } = useNavigationGuard({ keepOpenPaths })
  const contentSegment = useSelectedLayoutSegment()
  const isOpen = openCount > 0
  const frameRef = useMenuYield(isOpen)

  const register = React.useCallback(() => {
    setOpenCount((count) => count + 1)
    return () => setOpenCount((count) => count - 1)
  }, [])

  const value = React.useMemo(
    () => ({ container, contentSegment, register, registerUnsaved, guard, isRepeated }),
    [container, contentSegment, register, registerUnsaved, guard, isRepeated]
  )

  return (
    <SideDrawerFrameContext.Provider value={value}>
      <div ref={frameRef} data-slot="side-drawer-frame" className="md:@container/frame md:overflow-x-clip">
        <div className="md:flex md:justify-center">
          <div
            className={cn(
              "min-w-0 md:max-w-full md:flex-1 md:transition-[max-width] md:duration-300 md:ease-out motion-reduce:transition-none",
              isOpen && "@[920px]/frame:max-w-[816px]"
            )}
          >
            {children}
          </div>
          <div
            ref={setContainer}
            data-slot="side-drawer-container"
            className={cn(
              "z-10 md:sticky md:top-(--app-header-height) md:h-[calc(100svh-var(--app-header-height))] md:w-0 md:shrink-0 md:transition-[width] md:duration-300 md:ease-out motion-reduce:transition-none",
              isOpen && "@[920px]/frame:w-[380px]"
            )}
          />
        </div>
      </div>
      {drawers}
      <DiscardDialog {...dialog} />
    </SideDrawerFrameContext.Provider>
  )
}

/** Esconde o menu enquanto há drawer e falta largura; devolve quando o último fecha. */
function useMenuYield(isOpen: boolean) {
  const frameRef = React.useRef<HTMLDivElement>(null)
  const { open: menuOpen, setOpen: setMenuOpen, isMobile } = useSidebar()
  const hidByFrameRef = React.useRef(false)

  const onChange = React.useEffectEvent((hasDrawer: boolean) => {
    if (hasDrawer) {
      const width = frameRef.current?.clientWidth ?? 0
      if (!isMobile && menuOpen && width < SIDE_BY_SIDE_MIN_WIDTH) {
        hidByFrameRef.current = true
        setMenuOpen(false)
      }
    } else if (hidByFrameRef.current) {
      hidByFrameRef.current = false
      setMenuOpen(true)
    }
  })

  React.useEffect(() => onChange(isOpen), [isOpen])

  return frameRef
}
