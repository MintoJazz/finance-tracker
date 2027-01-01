"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"

interface Options {
  /** Caminhos que abrem por cima da tela, sem fechar o drawer. */
  keepOpenPaths: readonly string[]
}

/**
 * Controla as navegações que passam pela moldura: segura as que fechariam um formulário alterado
 * e ignora as repetidas (`isRepeated`).
 */
export function useNavigationGuard({ keepOpenPaths }: Options) {
  const router = useRouter()
  const countsRef = React.useRef({ frame: 0, over: 0 })
  const pendingRef = React.useRef<(() => void) | null>(null)
  const [isAsking, setIsAsking] = React.useState(false)

  const registerUnsaved = React.useCallback(() => countIn(countsRef.current, "frame"), [])
  const registerOverUnsaved = React.useCallback(() => countIn(countsRef.current, "over"), [])

  const ask = React.useCallback((proceed: () => void) => {
    pendingRef.current = proceed
    setIsAsking(true)
  }, [])

  // Sair da tela leva as duas camadas; fechar a de cima, só ela.
  const guard = React.useCallback((proceed: () => void) => (countsRef.current.frame + countsRef.current.over > 0 ? ask(proceed) : proceed()), [ask])
  const guardOver = React.useCallback((proceed: () => void) => (countsRef.current.over > 0 ? ask(proceed) : proceed()), [ask])
  const over = React.useMemo(() => ({ registerUnsaved: registerOverUnsaved, guard: guardOver }), [registerOverUnsaved, guardOver])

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

      const overPath = keepOpenPaths.find((path) => link.pathname.startsWith(path))
      // Com um já aberto por cima, o novo toma o lugar dele, também no histórico: fechar volta à tela.
      const isSwap = overPath !== undefined && window.location.pathname.startsWith(overPath)
      const { frame: inFrame, over: inOver } = countsRef.current
      const isUnsaved = inOver > 0 || (inFrame > 0 && overPath === undefined)

      if (!isCurrent(href) && (isUnsaved || isSwap)) {
        event.preventDefault()
        if (isUnsaved) event.stopPropagation()
        const hold = overPath === undefined ? guard : guardOver
        hold(() => {
          if (!isRepeated(href)) (isSwap ? router.replace : router.push)(href)
        })
        return
      }
      // Sem parar a propagação: um item de menu ainda precisa do clique para fechar o menu.
      if (isRepeated(href)) event.preventDefault()
    }

    document.addEventListener("click", onClick, true)
    return () => document.removeEventListener("click", onClick, true)
  }, [guard, guardOver, isRepeated, keepOpenPaths, router])

  return { registerUnsaved, guard, over, isRepeated, dialog: { isOpen: isAsking, onDiscard: discard, onKeep: keep } }
}

/** Quantos formulários alterados há em cada camada: os drawers da tela e o que abre por cima deles. */
function countIn(counts: Record<"frame" | "over", number>, layer: "frame" | "over") {
  counts[layer] += 1
  return () => {
    counts[layer] -= 1
  }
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
