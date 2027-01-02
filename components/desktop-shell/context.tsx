"use client"

import * as React from "react"
import { SidebarProvider } from "@/components/ui/sidebar"
import { useBreakpoint } from "@/hooks/use-breakpoint"
import { MENU_COOKIE_MAX_AGE, MENU_COOKIE_NAME } from "./menu-cookie"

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
 * segue a largura dele (`ShellGroup`). O menu só fica no grupo quando o conteúdo mantém a
 * largura inteira: nunca na faixa `compact` e, na `medium`, só sem drawer. Fora dele, abre por cima
 * quando chamado, e só a escolha feita com ele ao lado é gravada e volta quando há largura.
 */
export function DesktopShellProvider({ defaultMenuOpen, children }: Props) {
  const [isMenuPreferred, setIsMenuPreferred] = React.useState(defaultMenuOpen)
  const [isMenuCalled, setIsMenuCalled] = React.useState(false)
  const [drawers, setDrawers] = React.useState<CloseDrawer[]>([])
  const breakpoint = useBreakpoint()

  const hasDrawer = drawers.length > 0
  const hasMenuRoom = breakpoint === "wide" || (breakpoint === "medium" && !hasDrawer)
  if (hasMenuRoom && isMenuCalled) setIsMenuCalled(false)

  const isMenuOverlay = !hasMenuRoom && isMenuCalled
  const isMenuOpen = hasMenuRoom ? isMenuPreferred : isMenuCalled

  const onMenuOpenChange = React.useCallback(
    (open: boolean) => {
      if (!hasMenuRoom) return setIsMenuCalled(open)
      setIsMenuPreferred(open)
      document.cookie = `${MENU_COOKIE_NAME}=${open}; path=/; max-age=${MENU_COOKIE_MAX_AGE}; samesite=lax`
    },
    [hasMenuRoom]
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
        className="group/shell flex-col [--shell-drawer:0px] [--shell-menu:0px] min-[76rem]:data-[drawer=open]:[--shell-drawer:380px] min-[76rem]:data-[menu=docked]:[--shell-menu:16rem]"
      >
        {children}
      </SidebarProvider>
    </DesktopShellContext.Provider>
  )
}
