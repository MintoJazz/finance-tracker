"use client"

import { useCallback, useSyncExternalStore } from "react"

const TICK_MS = 250
const getServerSnapshot = () => 0

/** Segundos que faltam até `target` (epoch em ms), atualizados a cada segundo. `null` ou passado: `0`. */
export function useSecondsUntil(target: number | null): number {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (target === null) return () => {}
      const timer = setInterval(() => {
        onChange()
        if (Date.now() >= target) clearInterval(timer)
      }, TICK_MS)
      return () => clearInterval(timer)
    },
    [target],
  )
  // O número só muda de segundo em segundo; entre um e outro a tela não é redesenhada.
  const getSnapshot = () => (target === null ? 0 : Math.max(0, Math.ceil((target - Date.now()) / 1000)))

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
