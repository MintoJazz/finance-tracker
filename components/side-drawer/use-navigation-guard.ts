"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"

interface Options {
  /** Caminhos que abrem por cima da tela, sem fechar o drawer (ex.: uma janela). */
  keepOpenPaths: readonly string[]
}

/**
 * Controla as navegações que passam pela moldura: segura as que fechariam um formulário alterado
 * e ignora as repetidas (`isRepeated`).
 */
export function useNavigationGuard({ keepOpenPaths }: Options) {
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

  const isRepeated = useRepeatedNavigation()

  // Links do menu, do cabeçalho e da tela navegam sozinhos: a pergunta precisa vir antes deles.
  React.useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null
      if (!link || link.target === "_blank" || link.origin !== window.location.origin) return
      const href = link.pathname + link.search

      if (countRef.current > 0 && !isCurrent(href) && !keepOpenPaths.some((path) => link.pathname.startsWith(path))) {
        event.preventDefault()
        event.stopPropagation()
        guard(() => router.push(href))
        return
      }
      // Sem parar a propagação: um item de menu ainda precisa do clique para fechar o menu.
      if (isRepeated(href)) event.preventDefault()
    }

    document.addEventListener("click", onClick, true)
    return () => document.removeEventListener("click", onClick, true)
  }, [guard, isRepeated, keepOpenPaths, router])

  return { registerUnsaved, guard, isRepeated, dialog: { isOpen: isAsking, onDiscard: discard, onKeep: keep } }
}

const isCurrent = (href: string) => href === window.location.pathname + window.location.search

/**
 * Diz se `href` já está aberto ou a caminho; se não, marca-o como a caminho.
 * Navegar de novo para o mesmo endereço faz o Next recarregar a rota inteira, e no endereço de um
 * drawer isso esvazia a tela ao lado.
 */
function useRepeatedNavigation() {
  const pathname = usePathname()
  const pendingRef = React.useRef<{ href: string; from: string } | null>(null)

  React.useEffect(() => {
    pendingRef.current = null
  }, [pathname])

  return React.useCallback((href: string) => {
    if (isCurrent(href)) return true
    const from = window.location.href
    const pending = pendingRef.current
    if (pending?.href === href && pending.from === from) return true
    pendingRef.current = { href, from }
    return false
  }, [])
}
