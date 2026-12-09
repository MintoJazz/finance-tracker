"use client"

import * as React from "react"
import { usePathname } from "next/navigation"

export interface UseScrollCollapseOptions {
  /** Minimum scroll delta in px before collapsing or expanding. @default 8 */
  threshold?: number
  /** Time in ms after scrolling stops before expanding back. @default 600 */
  idleDelay?: number
  /** Whether collapse detection is active. @default true */
  enabled?: boolean
}

export interface UseScrollCollapseReturn {
  collapsed: boolean
  expand: () => void
}

export function useScrollCollapse({
  threshold = 8,
  idleDelay = 600,
  enabled = true,
}: UseScrollCollapseOptions = {}): UseScrollCollapseReturn {
  const pathname = usePathname()
  const [state, setState] = React.useState<{
    pathname: string
    collapsed: boolean
  }>({
    pathname,
    collapsed: false,
  })

  const collapsedRef = React.useRef(false)
  const anchorYRef = React.useRef(0)
  const idleTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearIdleTimer = React.useCallback(() => {
    if (idleTimerRef.current !== null) {
      clearTimeout(idleTimerRef.current)
      idleTimerRef.current = null
    }
  }, [])

  const setCollapsedForCurrentPath = React.useCallback(
    (next: boolean) => {
      collapsedRef.current = next
      setState((prev) => {
        if (prev.pathname === pathname && prev.collapsed === next) {
          return prev
        }
        return { pathname, collapsed: next }
      })
    },
    [pathname]
  )

  const expand = React.useCallback(() => {
    clearIdleTimer()
    if (typeof window !== "undefined") {
      anchorYRef.current = Math.max(0, window.scrollY)
    }
    setCollapsedForCurrentPath(false)
  }, [clearIdleTimer, setCollapsedForCurrentPath])

  React.useEffect(() => {
    collapsedRef.current = false
    clearIdleTimer()

    if (!enabled || typeof window === "undefined") return

    const getClampedScrollY = () => {
      const doc = document.documentElement
      const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight)
      const raw = window.scrollY
      return maxScroll > 0
        ? Math.min(Math.max(0, raw), maxScroll)
        : Math.max(0, raw)
    }

    anchorYRef.current = getClampedScrollY()

    const scheduleIdleExpand = () => {
      clearIdleTimer()
      idleTimerRef.current = setTimeout(() => {
        idleTimerRef.current = null
        anchorYRef.current = getClampedScrollY()
        setCollapsedForCurrentPath(false)
      }, idleDelay)
    }

    const onScroll = () => {
      const currentY = getClampedScrollY()

      if (currentY <= threshold) {
        clearIdleTimer()
        anchorYRef.current = currentY
        if (collapsedRef.current) {
          setCollapsedForCurrentPath(false)
        }
        return
      }

      const delta = currentY - anchorYRef.current

      if (!collapsedRef.current) {
        if (delta >= threshold) {
          anchorYRef.current = currentY
          setCollapsedForCurrentPath(true)
          scheduleIdleExpand()
        } else if (delta < 0) {
          anchorYRef.current = currentY
        }
      } else {
        if (delta <= -threshold) {
          clearIdleTimer()
          anchorYRef.current = currentY
          setCollapsedForCurrentPath(false)
        } else if (delta > 0) {
          anchorYRef.current = currentY
          scheduleIdleExpand()
        }
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true })

    return () => {
      window.removeEventListener("scroll", onScroll)
      clearIdleTimer()
    }
  }, [
    pathname,
    enabled,
    threshold,
    idleDelay,
    clearIdleTimer,
    setCollapsedForCurrentPath,
  ])

  const collapsed =
    enabled && state.pathname === pathname ? state.collapsed : false

  return { collapsed, expand }
}
