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
import { ActionIsland, ActionIslandMore } from "./action-island"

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

/** Drawer com as ações da tela, abertas pelo botão da ilha. As em destaque já são pílulas nela. */
export function GlobalActionsMobile() {
  const { actions } = useGlobalActionsContext()
  const [open, setOpen] = React.useState(false)
  const title = useCurrentTitle()

  const [pills, list] = React.useMemo(
    () => [actions.filter((action) => action.featured), actions.filter((action) => !action.featured)],
    [actions]
  )

  if (actions.length === 0) return null

  return (
    <ActionIsland pills={pills}>
      {list.length > 0 && (
        <ActionsDrawer open={open} onOpenChange={setOpen} trigger={<ActionIslandMore />}>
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
                  onSelect={() => setOpen(false)}
                />
              ))}
            </DrawerList>
          </section>
        </ActionsDrawer>
      )}
    </ActionIsland>
  )
}
