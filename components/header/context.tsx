"use client"

import { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react"
import type { RouteMap } from "./types"

type Labels = Partial<Record<string, string>>

const HeaderContext = createContext<{
  routes: RouteMap
  labels: Labels
  setLabel: (key: string, value: string | undefined) => void
  /** O nome da tela já aparece no conteúdo, então o cabeçalho não o repete. */
  isTitleInView: boolean
  setIsTitleInView: (isInView: boolean) => void
} | null>(null)

export function HeaderProvider({ routes, children }: { routes: RouteMap; children: React.ReactNode }) {
  const [labels, setLabels] = useState<Labels>({})
  const [isTitleInView, setIsTitleInView] = useState(false)

  const setLabel = useCallback((key: string, value: string | undefined) => {
    setLabels(prev => {
      if (prev[key] === value) return prev
      return { ...prev, [key]: value }
    })
  }, [])

  const value = useMemo(() => ({ routes, labels, setLabel, isTitleInView, setIsTitleInView }), [routes, labels, setLabel, isTitleInView])

  return (
    <HeaderContext.Provider value={value}>
      {children}
    </HeaderContext.Provider>
  )
}

export function useHeaderContext() {
  const ctx = useContext(HeaderContext)
  if (!ctx) throw new Error("useHeaderContext must be used within HeaderProvider")
  return ctx
}

export function useBreadcrumbLabel(key: string, value: string | null | undefined) {
  const ctx = useContext(HeaderContext)
  const setLabel = ctx?.setLabel

  useEffect(() => {
    if (!setLabel) return
    setLabel(key, value ?? undefined)
    return () => setLabel(key, undefined)
  }, [setLabel, key, value])
}

/** Para o título da tela dentro do conteúdo: enquanto ele está à vista, o cabeçalho não o repete. */
export function usePageTitleRef() {
  const setIsTitleInView = useContext(HeaderContext)?.setIsTitleInView

  return useCallback((node: HTMLElement | null) => {
    if (!node || !setIsTitleInView) return
    setIsTitleInView(true)
    // Desconta o cabeçalho, que cobre o topo da página (`--app-header-height` no desktop).
    const observer = new IntersectionObserver(
      ([entry]) => setIsTitleInView(entry.isIntersecting),
      { rootMargin: "-56px 0px 0px" }
    )
    observer.observe(node)
    return () => {
      observer.disconnect()
      setIsTitleInView(false)
    }
  }, [setIsTitleInView])
}
