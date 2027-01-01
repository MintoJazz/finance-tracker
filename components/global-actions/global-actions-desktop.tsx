"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { MoreHorizontal } from "lucide-react"
import { ActionsMenu, renderActionIcon } from "@/components/actions/menu"
import { useDesktopShell } from "@/components/desktop-shell"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import type { ResolvedAction } from "@/types/actions.types"
import { useGlobalActionsContext } from "./context"

const MAX_PAGE_SLOTS = 2

/** Botão do cabeçalho: sem borda, e marcado enquanto está aberto o que ele abre. */
export const HEADER_BUTTON_CLASS =
  "gap-1.5 text-[0.8rem] [&_svg:not([class*='size-'])]:size-3.5 [&_svg]:text-muted-foreground aria-expanded:bg-foreground/8 aria-expanded:hover:bg-foreground/12 aria-expanded:[&_svg]:text-foreground"

/** Cabeçalho estreito: só o ícone, com o texto para leitores de tela. */
export const HEADER_LABEL_CLASS = "@max-[720px]/header:sr-only"

/** Se o endereço aberto é o da ação: o mesmo caminho e, no que ela diz da busca, os mesmos valores. */
function isOpenAt(href: string, pathname: string, search: URLSearchParams) {
  const [path, query] = href.split("?")
  return path === pathname && [...new URLSearchParams(query)].every(([key, value]) => search.get(key) === value)
}

function PageAction({ action, isOpen, onClose }: { action: ResolvedAction; isOpen: boolean; onClose: () => void }) {
  const href = isOpen ? undefined : action.href

  return (
    <Button
      variant="ghost"
      disabled={action.disabled}
      aria-expanded={isOpen || undefined}
      className={HEADER_BUTTON_CLASS}
      title={typeof action.label === "string" ? action.label : undefined}
      render={href ? <Link href={href} /> : undefined}
      nativeButton={!href}
      onClick={href ? undefined : () => (isOpen ? onClose() : action.onClick?.())}
    >
      {renderActionIcon(action.icon)}
      <span className={HEADER_LABEL_CLASS}>{action.label}</span>
      {action.count !== undefined && (
        <span className="grid h-4.5 min-w-4.5 place-items-center rounded-full bg-primary px-1 text-[0.7rem] text-primary-foreground tabular-nums">
          {action.count}
        </span>
      )}
    </Button>
  )
}

/** Ações da página e, num grupo à parte, as operações presentes em todas as páginas. */
export function GlobalActionsDesktop() {
  const { page, defaults } = useGlobalActionsContext()
  const { hasDrawer, closeDrawer } = useDesktopShell()
  const pathname = usePathname()
  const search = useSearchParams()
  const visible = page.slice(0, MAX_PAGE_SLOTS)
  const overflow = page.slice(MAX_PAGE_SLOTS)

  // Com um drawer aberto, o endereço atual é o dele.
  const isOpen = (action: ResolvedAction) =>
    hasDrawer &&
    (action.active ?? (action.href !== undefined && isOpenAt(action.href, pathname, search)))

  return (
    <div className="flex shrink-0 items-center gap-0.5">
      {visible.map((action) => (
        <PageAction key={action.id} action={action} isOpen={isOpen(action)} onClose={closeDrawer} />
      ))}
      {overflow.length > 0 && (
        <ActionsMenu
          resolvedActions={overflow}
          trigger={
            <Button
              variant="ghost"
              size="icon"
              aria-label="Mais ações"
              className={overflow.some(isOpen) ? "bg-foreground/8" : undefined}
            >
              <MoreHorizontal className="size-4" />
            </Button>
          }
        />
      )}
      {defaults.length > 0 && (
        <ButtonGroup aria-label="Operações" className="ml-2">
          {defaults.map((action) => {
            const isActive = isOpen(action)
            const href = isActive ? undefined : action.href
            return (
              <Button
                key={action.id}
                variant="outline"
                disabled={action.disabled}
                aria-expanded={isActive || undefined}
                className="gap-1.5 text-[0.8rem]"
                render={href ? <Link href={href} /> : undefined}
                nativeButton={!href}
                onClick={href ? undefined : () => (isActive ? closeDrawer() : action.onClick?.())}
              >
                {renderActionIcon(action.icon, "size-3.5")}
                {action.label}
              </Button>
            )
          })}
        </ButtonGroup>
      )}
    </div>
  )
}
