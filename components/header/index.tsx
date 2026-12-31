"use client"

import { useMemo } from "react"
import { usePathname } from "next/navigation"
import { buildTrail } from "./utils"
import { useHeaderContext } from "./context"
import { HeaderDesktop } from "./header-desktop"
import { HeaderMobile } from "./header-mobile"
import { useIsScrolled } from "./use-is-scrolled"

export function AppHeader() {
  const pathname = usePathname()
  const { routes, labels } = useHeaderContext()
  const trail = useMemo(() => buildTrail(routes, pathname, labels), [routes, pathname, labels])
  const isScrolled = useIsScrolled()

  return (
    <header
      data-scrolled={isScrolled || undefined}
      className="h-(--app-header-height) shrink-0 border-b border-border/40 bg-background md:sticky md:top-0 md:z-20 md:border-transparent md:transition-colors md:data-scrolled:border-border"
    >
      <div className="relative flex h-full min-w-0 items-center px-4 md:hidden">
        <HeaderMobile trail={trail} className="min-w-0 flex-1" />
      </div>
      <HeaderDesktop />
    </header>
  )
}

export { HeaderProvider, useBreadcrumbLabel, usePageTitleRef } from "./context"
export { buildHref } from "./utils"
export type { RouteDefinition, RouteMap } from "./types"
export { useCurrentTitle } from "./use-current-title"
