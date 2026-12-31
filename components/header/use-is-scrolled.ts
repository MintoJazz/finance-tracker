"use client"

import { useSyncExternalStore } from "react"

const subscribe = (onChange: () => void) => {
  window.addEventListener("scroll", onChange, { passive: true })
  return () => window.removeEventListener("scroll", onChange)
}

/** A página saiu do topo. */
export function useIsScrolled() {
  return useSyncExternalStore(
    subscribe,
    () => window.scrollY > 0,
    () => false
  )
}
