"use client"

import * as React from "react"
import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { ActionsDrawer } from "@/components/actions/drawer"
import { renderActionIcon } from "@/components/actions/menu"
import {
  DrawerList,
  DrawerListIcon,
  drawerListItemClassName,
} from "@/components/drawer-list"
import { useCurrentTitle } from "@/components/header/use-current-title"
import { cn } from "@/lib/utils"
import type { ResolvedAction } from "@/types/actions.types"
import { useGlobalActionsContext } from "./context"
import { PageActionsFab } from "./page-actions-fab"

const TONE_STYLES = {
  positive: {
    tile: "border-emerald-500/25 hover:bg-emerald-500/5",
    icon: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  },
  negative: {
    tile: "border-destructive/25 hover:bg-destructive/5",
    icon: "bg-destructive/15 text-destructive",
  },
} as const

function FeaturedTile({
  action,
  onSelect,
}: {
  action: ResolvedAction
  onSelect: () => void
}) {
  const tone = action.tone ? TONE_STYLES[action.tone] : null
  const className = cn(
    "flex flex-col items-center justify-center gap-2.5 rounded-xl border border-border bg-card/60 px-3 py-4 text-sm font-semibold shadow-xs transition-all active:scale-[0.98]",
    tone?.tile ?? "hover:bg-muted/60"
  )
  const content = (
    <>
      <span
        className={cn(
          "flex size-12 items-center justify-center rounded-full [&_svg]:size-6",
          tone?.icon ?? "bg-muted text-foreground"
        )}
      >
        {renderActionIcon(action.icon, "size-6")}
      </span>
      <span>{action.label}</span>
    </>
  )

  return action.href ? (
    <Link href={action.href} className={className} onClick={onSelect}>
      {content}
    </Link>
  ) : (
    <button
      type="button"
      disabled={action.disabled}
      className={className}
      onClick={() => {
        onSelect()
        void action.onClick?.()
      }}
    >
      {content}
    </button>
  )
}

function ListItem({
  action,
  primary,
  onSelect,
}: {
  action: ResolvedAction
  primary: boolean
  onSelect: () => void
}) {
  const className = cn(
    drawerListItemClassName,
    action.variant === "destructive" && "text-destructive"
  )
  const content = (
    <>
      <DrawerListIcon className={cn(primary && "text-primary")}>
        {renderActionIcon(action.icon, "size-[18px]")}
      </DrawerListIcon>
      <span className="flex-1 truncate">{action.label}</span>
      {action.href && (
        <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" />
      )}
    </>
  )

  return action.href ? (
    <Link href={action.href} className={className} onClick={onSelect}>
      {content}
    </Link>
  ) : (
    <button
      type="button"
      disabled={action.disabled}
      className={className}
      onClick={() => {
        onSelect()
        void action.onClick?.()
      }}
    >
      {content}
    </button>
  )
}

export function GlobalActionsMobile() {
  const { actions } = useGlobalActionsContext()
  const [open, setOpen] = React.useState(false)
  const title = useCurrentTitle()

  const featured = React.useMemo(
    () => actions.filter((action) => action.featured),
    [actions]
  )
  const list = React.useMemo(
    () => actions.filter((action) => !action.featured),
    [actions]
  )

  if (actions.length === 0) return null

  const close = () => setOpen(false)

  return (
    <div className="md:hidden">
      <ActionsDrawer
        open={open}
        onOpenChange={setOpen}
        header={
          featured.length > 0 ? (
            <div
              className={cn(
                "grid gap-2.5",
                featured.length === 1 ? "grid-cols-1" : "grid-cols-2"
              )}
            >
              {featured.map((action) => (
                <FeaturedTile key={action.id} action={action} onSelect={close} />
              ))}
            </div>
          ) : undefined
        }
        trigger={<PageActionsFab open={open} />}
      >
        {list.length > 0 && (
          <section className="mt-1 flex flex-col gap-2">
            <h3 className="px-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {title ?? "Nesta tela"}
            </h3>
            <DrawerList>
              {list.map((action, index) => (
                <ListItem
                  key={action.id}
                  action={action}
                  primary={index === 0}
                  onSelect={close}
                />
              ))}
            </DrawerList>
          </section>
        )}
      </ActionsDrawer>
    </div>
  )
}
