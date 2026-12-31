"use client"

import * as React from "react"
import { useRouter } from "next/navigation"

interface Options {
  /** Caminhos que abrem por cima da tela, sem fechar o drawer (ex.: uma janela). */
  keepOpenPaths: readonly string[]
}

/** Guarda os formulários alterados e segura as navegações que os fechariam. */
export function useUnsavedChanges({ keepOpenPaths }: Options) {
  const router = useRouter()
  const countRef = React.useRef(0)
  const pendingRef = React.useRef<(() => void) | null>(null)
  const [isAsking, setIsAsking] = React.useState(false)

  const registerUnsaved = React.useCallback(() => {
    countRef.current += 1
    return () => {
      countRef.current -= 1
    }
  }, [])

  const guard = React.useCallback((proceed: () => void) => {
    if (countRef.current === 0) return proceed()
    pendingRef.current = proceed
    setIsAsking(true)
  }, [])

  const keep = React.useCallback(() => {
    pendingRef.current = null
    setIsAsking(false)
  }, [])

  const discard = React.useCallback(() => {
    const proceed = pendingRef.current
    pendingRef.current = null
    setIsAsking(false)
    proceed?.()
  }, [])

  // Links do menu, do cabeçalho e da tela navegam sozinhos: a pergunta precisa vir antes deles.
  React.useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (countRef.current === 0 || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null
      if (!link || link.target === "_blank" || link.origin !== window.location.origin) return
      if (keepOpenPaths.some((path) => link.pathname.startsWith(path))) return

      event.preventDefault()
      event.stopPropagation()
      guard(() => router.push(link.pathname + link.search))
    }

    document.addEventListener("click", onClick, true)
    return () => document.removeEventListener("click", onClick, true)
  }, [guard, keepOpenPaths, router])

  return { registerUnsaved, guard, dialog: { isOpen: isAsking, onDiscard: discard, onKeep: keep } }
}
