"use client"

import * as React from "react"
import { SidebarProvider } from "@/components/ui/sidebar"
import { MENU_COOKIE_MAX_AGE, MENU_COOKIE_NAME } from "./menu-cookie"

/** Abaixo disto não cabem o menu (256px), o conteúdo (540px) e o drawer (380px) lado a lado. */
const NARROW_QUERY = "(max-width: 1175.98px)"

type CloseDrawer = () => void

export interface DesktopShellContextValue {
  /** Há drawer lateral aberto: o grupo alarga para ele caber ao lado do conteúdo. */
  hasDrawer: boolean
  /** O menu está aberto por cima do conteúdo, porque ao lado dele não há largura. */
  isMenuOverlay: boolean
  /** Avisa que há um drawer aberto e como fechá-lo. Devolve a função que desfaz. */
  registerDrawer: (close: CloseDrawer) => () => void
  /** Fecha o drawer da frente. */
  closeDrawer: () => void
  closeMenuOverlay: () => void
}

const noop = () => {}

const DesktopShellContext = React.createContext<DesktopShellContextValue>({
  hasDrawer: false,
  isMenuOverlay: false,
  registerDrawer: () => noop,
  closeDrawer: noop,
  closeMenuOverlay: noop,
})

export const useDesktopShell = () => React.useContext(DesktopShellContext)

interface Props {
  /** Preferência gravada (`readMenuPreference`). */
  defaultMenuOpen: boolean
  children: React.ReactNode
}

/**
 * Estado do layout do desktop: menu, conteúdo e drawer formam um grupo centralizado, e o cabeçalho
 * segue a largura dele (`ShellGroup`). Só a escolha da pessoa é gravada; o menu que se esconde para
 * dar lugar a um drawer volta sozinho.
 */
export function DesktopShellProvider({ defaultMenuOpen, children }: Props) {
  const [isMenuPreferred, setIsMenuPreferred] = React.useState(defaultMenuOpen)
  const [isMenuCalled, setIsMenuCalled] = React.useState(false)
  const [drawers, setDrawers] = React.useState<CloseDrawer[]>([])
  const isNarrow = useIsNarrow()

  const hasDrawer = drawers.length > 0
  const isCrowded = hasDrawer && isNarrow
  if (!isCrowded && isMenuCalled) setIsMenuCalled(false)

  const isMenuOverlay = isCrowded && isMenuCalled
  const isMenuOpen = isCrowded ? isMenuCalled : isMenuPreferred

  const onMenuOpenChange = React.useCallback(
    (open: boolean) => {
      if (isCrowded) return setIsMenuCalled(open)
      setIsMenuPreferred(open)
      document.cookie = `${MENU_COOKIE_NAME}=${open}; path=/; max-age=${MENU_COOKIE_MAX_AGE}; samesite=lax`
    },
    [isCrowded]
  )

  const registerDrawer = React.useCallback((close: CloseDrawer) => {
    setDrawers((current) => [...current, close])
    return () => setDrawers((current) => current.filter((item) => item !== close))
  }, [])

  const value = React.useMemo<DesktopShellContextValue>(
    () => ({
      hasDrawer,
      isMenuOverlay,
      registerDrawer,
      closeDrawer: () => drawers.at(-1)?.(),
      closeMenuOverlay: () => setIsMenuCalled(false),
    }),
    [drawers, hasDrawer, isMenuOverlay, registerDrawer]
  )

  return (
    <DesktopShellContext.Provider value={value}>
      <SidebarProvider
        open={isMenuOpen}
        onOpenChange={onMenuOpenChange}
        data-menu={isMenuOpen && !isMenuOverlay ? "docked" : undefined}
        data-drawer={hasDrawer ? "open" : undefined}
        className="group/shell flex-col [--shell-drawer:0px] [--shell-menu:0px] data-[drawer=open]:[--shell-drawer:380px] data-[menu=docked]:[--shell-menu:16rem]"
      >
        {children}
      </SidebarProvider>
    </DesktopShellContext.Provider>
  )
}

const subscribeNarrow = (onChange: () => void) => {
  const query = window.matchMedia(NARROW_QUERY)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

function useIsNarrow() {
  return React.useSyncExternalStore(
    subscribeNarrow,
    () => window.matchMedia(NARROW_QUERY).matches,
    () => false
  )
}
