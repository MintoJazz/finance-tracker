"use client"

import { HeaderDesktop } from "./header-desktop"
import { HeaderMobile } from "./header-mobile"
import { useIsScrolled } from "./use-is-scrolled"

/** No celular, fica por cima do conteúdo, sem ocupar altura, e só os botões recebem toque. */
export function AppHeader() {
  const isScrolled = useIsScrolled()

  return (
    <header
      data-scrolled={isScrolled || undefined}
      className="group/header pointer-events-none sticky top-0 z-20 -mb-(--app-header-height) h-(--app-header-height) shrink-0 md:pointer-events-auto md:mb-0 md:border-b md:border-transparent md:bg-background md:transition-colors md:data-scrolled:border-border"
    >
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 -bottom-3 bg-linear-to-b from-background from-55% to-transparent opacity-0 transition-opacity group-data-scrolled/header:opacity-100 motion-reduce:transition-none md:hidden"
      />
      <HeaderMobile />
      <HeaderDesktop />
    </header>
  )
}

export { HeaderProvider, useBreadcrumbLabel, usePageTitleRef } from "./context"
export { buildHref } from "./utils"
export type { RouteDefinition, RouteMap } from "./types"
export { PageTitleMobile } from "./page-title-mobile"
export { useCurrentTitle } from "./use-current-title"
