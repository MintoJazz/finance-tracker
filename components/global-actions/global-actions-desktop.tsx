"use client"

import * as React from "react"
import Link from "next/link"
import { MoreHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { ActionsMenu, renderActionIcon } from "@/components/actions/menu"
import type { ResolvedAction } from "@/types/actions.types"
import { useGlobalActionsContext } from "./context"

const MAX_PAGE_SLOTS = 2

/** `compact`: só o ícone enquanto a janela é estreita demais para o texto. */
function HeaderAction({ action, compact = false }: { action: ResolvedAction; compact?: boolean }) {
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={action.disabled}
      className="gap-1.5 text-xs"
      title={compact && typeof action.label === "string" ? action.label : undefined}
      render={action.href ? <Link href={action.href} /> : undefined}
      nativeButton={!action.href}
      onClick={action.href ? undefined : () => action.onClick?.()}
    >
      {renderActionIcon(action.icon, "size-3.5")}
      <span className={compact ? "max-lg:sr-only" : undefined}>{action.label}</span>
    </Button>
  )
}

/** Ações da página, um divisor e as ações presentes em todas as páginas. */
export function GlobalActionsDesktop() {
  const { page, defaults } = useGlobalActionsContext()
  const visible = page.slice(0, MAX_PAGE_SLOTS)
  const overflow = page.slice(MAX_PAGE_SLOTS)

  return (
    <div className="flex items-center gap-2">
      {visible.map((action) => (
        <HeaderAction key={action.id} action={action} compact />
      ))}
      {overflow.length > 0 && (
        <ActionsMenu
          resolvedActions={overflow}
          trigger={
            <Button variant="outline" size="icon-sm" aria-label="Mais ações">
              <MoreHorizontal className="size-4" />
            </Button>
          }
        />
      )}
      {page.length > 0 && defaults.length > 0 && (
        <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center" />
      )}
      {defaults.map((action) => (
        <HeaderAction key={action.id} action={action} />
      ))}
    </div>
  )
}
