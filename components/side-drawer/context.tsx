"use client"

import * as React from "react"

export interface SideDrawerFrameContextValue {
  /** Onde os drawers são desenhados; `null` até a moldura montar. */
  container: HTMLElement | null
  /** Avisa que há um drawer aberto. Devolve a função que desfaz. */
  register: () => () => void
  /** Avisa que há um formulário alterado e não salvo. Devolve a função que desfaz. */
  registerUnsaved: () => () => void
  /** Roda `proceed` agora ou, se algo não foi salvo, só depois de o usuário aceitar descartar. */
  guard: (proceed: () => void) => void
}

export const SideDrawerFrameContext = React.createContext<SideDrawerFrameContextValue | null>(null)

const runNow = (proceed: () => void) => proceed()

/** Protege uma navegação que fecharia um drawer com alterações não salvas. */
export function useUnsavedGuard(): SideDrawerFrameContextValue["guard"] {
  return React.useContext(SideDrawerFrameContext)?.guard ?? runNow
}
