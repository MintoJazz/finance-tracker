"use client"

import { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react"
import type { RouteMap } from "./types"

type Labels = Partial<Record<string, string>>

const HeaderContext = createContext<{
  routes: RouteMap
  labels: Labels
  setLabel: (key: string, value: string | undefined) => void
} | null>(null)

export function HeaderProvider({ routes, children }: { routes: RouteMap; children: React.ReactNode }) {
  const [labels, setLabels] = useState<Labels>({})

  const setLabel = useCallback((key: string, value: string | undefined) => {
    setLabels(prev => {
      if (prev[key] === value) return prev
      return { ...prev, [key]: value }
    })
  }, [])

  const value = useMemo(() => ({ routes, labels, setLabel }), [routes, labels, setLabel])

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
