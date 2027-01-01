"use client"

import * as React from "react"

export interface SideDrawerFrameContextValue {
  /** Onde os drawers são desenhados; `null` até a moldura montar. */
  container: HTMLElement | null
  /** Rota mostrada no centro, relativa ao módulo; `null` é a lista. */
  contentSegment: string | null
  /** Avisa que há um formulário alterado e não salvo. Devolve a função que desfaz. */
  registerUnsaved: () => () => void
  /** Roda `proceed` agora ou, se algo não foi salvo, só depois de o usuário aceitar descartar. */
  guard: (proceed: () => void) => void
  /** Diz se o endereço já está aberto ou a caminho. Navegar de novo para ele esvaziaria a tela ao lado. */
  isRepeated: (href: string) => boolean
  /** Há um drawer de fora da moldura na frente dos dela (`SideDrawerOverlay`). */
  isCovered: boolean
  /** Os drawers daqui são os que abrem por cima: avisa que um abriu. Devolve a função que desfaz. */
  cover?: () => () => void
}

export const SideDrawerFrameContext = React.createContext<SideDrawerFrameContextValue | null>(null)

const runNow = (proceed: () => void) => proceed()
const neverRepeated = () => false

/**
 * Rota no centro da moldura (`null` = lista). O endereço do navegador é o do drawer aberto,
 * então é por aqui que ele sabe sobre qual tela está, para fechar de volta para ela.
 */
export function useContentSegment(): string | null {
  return React.useContext(SideDrawerFrameContext)?.contentSegment ?? null
}

/** Protege uma navegação que fecharia um drawer com alterações não salvas. */
export function useUnsavedGuard(): SideDrawerFrameContextValue["guard"] {
  return React.useContext(SideDrawerFrameContext)?.guard ?? runNow
}

/** Para navegação por código: `isRepeated(href)` antes de cada `router.push`. Nos links, a moldura já confere. */
export function useIsRepeatedNavigation(): SideDrawerFrameContextValue["isRepeated"] {
  return React.useContext(SideDrawerFrameContext)?.isRepeated ?? neverRepeated
}
