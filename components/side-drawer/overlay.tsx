"use client"

import * as React from "react"
import { SideDrawerFrameContext, type SideDrawerFrameContextValue } from "./context"

export interface PublishedFrame extends SideDrawerFrameContextValue {
  /** A pergunta e o registro dos drawers que abrem por cima: fechar um deles não descarta o que está atrás. */
  over: Pick<SideDrawerFrameContextValue, "guard" | "registerUnsaved">
}

interface SideDrawerHostValue {
  frame: PublishedFrame | null
  setFrame: React.Dispatch<React.SetStateAction<PublishedFrame | null>>
  isCovered: boolean
  cover: () => () => void
}

const SideDrawerHostContext = React.createContext<SideDrawerHostValue | null>(null)

/** Fica acima das telas e das rotas que abrem de qualquer uma delas: leva a moldura da tela até essas rotas. */
export function SideDrawerHost({ children }: { children: React.ReactNode }) {
  const [frame, setFrame] = React.useState<PublishedFrame | null>(null)
  const [covers, setCovers] = React.useState(0)

  const cover = React.useCallback(() => {
    setCovers((count) => count + 1)
    return () => setCovers((count) => count - 1)
  }, [])

  const value = React.useMemo(() => ({ frame, setFrame, isCovered: covers > 0, cover }), [frame, covers, cover])
  return <SideDrawerHostContext.Provider value={value}>{children}</SideDrawerHostContext.Provider>
}

export const useIsCovered = () => React.useContext(SideDrawerHostContext)?.isCovered ?? false

/** A moldura da tela se apresenta à raiz enquanto existir. */
export function usePublishFrame(frame: PublishedFrame) {
  const setFrame = React.useContext(SideDrawerHostContext)?.setFrame
  React.useEffect(() => {
    setFrame?.(frame)
    return () => setFrame?.((current) => (current === frame ? null : current))
  }, [frame, setFrame])
}

/**
 * Os `SideDrawer` daqui abrem na moldura da tela atual, por cima do que já estiver aberto nela, que
 * volta como estava ao fechar. Sem uma `SideDrawerHost` acima ou uma moldura na tela, nada aparece.
 */
export function SideDrawerOverlay({ children }: { children: React.ReactNode }) {
  const host = React.useContext(SideDrawerHostContext)
  const frame = host?.frame ?? null
  const cover = host?.cover

  const value = React.useMemo<SideDrawerFrameContextValue | null>(
    () => frame && { ...frame, ...frame.over, isCovered: false, cover },
    [frame, cover]
  )
  if (!value) return null

  return <SideDrawerFrameContext.Provider value={value}>{children}</SideDrawerFrameContext.Provider>
}
