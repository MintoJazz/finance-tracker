"use client"

import * as React from "react"
import Link from "next/link"
import { ChevronUp } from "lucide-react"
import { renderActionIcon } from "@/components/actions/menu"
import { cn } from "@/lib/utils"
import type { ResolvedAction } from "@/types/actions.types"

const FOCUS_CLASS =
  "outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-foreground/60 dark:focus-visible:ring-ring"

const TONE_ICON_CLASS = {
  positive: "text-emerald-600 dark:text-emerald-400",
  negative: "text-destructive",
} as const

interface ActionIslandProps {
  /** Ações em destaque, em pílulas que rolam para o lado quando não cabem. */
  pills: ResolvedAction[]
  /** Botão fixo à direita, que abre o restante. */
  children?: React.ReactNode
}

/** Barra flutuante de ações do celular. */
export function ActionIsland({ pills, children }: ActionIslandProps) {
  return (
    <div
      role="group"
      aria-label="Ações"
      data-slot="action-island"
      className="fixed inset-x-3 bottom-[calc(0.875rem+env(safe-area-inset-bottom,0px))] z-40 flex h-(--action-island-height) items-center gap-1.5 rounded-full border bg-popover px-1.5 text-popover-foreground shadow-lg md:hidden"
    >
      <div className="no-scrollbar flex min-w-0 flex-1 snap-x gap-1.5 overflow-x-auto rounded-full">
        {pills.map((action) => (
          <ActionPill key={action.id} action={action} />
        ))}
      </div>
      {children}
    </div>
  )
}

function ActionPill({ action }: { action: ResolvedAction }) {
  const className = cn(
    "flex h-11.5 flex-[1_0_auto] snap-start items-center justify-center gap-2 rounded-full bg-muted px-4.5 text-[15px] font-semibold whitespace-nowrap transition-colors hover:bg-accent active:bg-accent disabled:opacity-50",
    FOCUS_CLASS
  )
  const content = (
    <>
      <span className={cn("flex", action.tone && TONE_ICON_CLASS[action.tone])}>
        {renderActionIcon(action.icon, "size-4.5")}
      </span>
      {action.label}
    </>
  )

  return action.href ? (
    <Link href={action.href} className={className}>
      {content}
    </Link>
  ) : (
    <button type="button" disabled={action.disabled} className={className} onClick={() => void action.onClick?.()}>
      {content}
    </button>
  )
}

export function ActionIslandMore({ className, ...props }: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label="Mais ações"
      {...props}
      className={cn(
        "flex size-11.5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground",
        FOCUS_CLASS,
        className
      )}
    >
      <ChevronUp aria-hidden className="size-5" />
    </button>
  )
}
