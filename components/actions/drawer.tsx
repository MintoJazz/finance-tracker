"use client"

import * as React from "react"
import { MoreHorizontal } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerTrigger,
} from "@/components/ui/drawer"
import type {
  ActionsMenuProps,
  ResolvedAction,
} from "@/types/actions.types"
import { DrawerActionBox } from "./drawer-action-box"
import { resolveActionGroups, resolveActions } from "./resolve"

export interface ActionsDrawerProps<TContext = void>
  extends Omit<ActionsMenuProps<TContext>, "trigger"> {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  trigger?: React.ReactElement | null
}

export function ActionsDrawer<TContext = void>({
  actions,
  actionGroups,
  resolvedActions,
  resolvedGroups,
  context,
  onAction,
  trigger,
  open,
  onOpenChange,
  children,
  label,
  header,
  footer,
  contentClassName,
}: ActionsDrawerProps<TContext>) {
  const [, setConfirmation] = React.useState<ResolvedAction | null>(null)

  const visibleGroups = React.useMemo<ResolvedAction[][]>(() => {
    if (resolvedGroups && resolvedGroups.length > 0) {
      return resolvedGroups.filter((group) => group.length > 0)
    }
    if (resolvedActions && resolvedActions.length > 0) {
      return [resolvedActions]
    }
    if (actionGroups && actionGroups.length > 0) {
      return resolveActionGroups(actionGroups, context as TContext)
    }
    if (actions) {
      const resolved = resolveActions(actions, context as TContext)
      return resolved.length > 0 ? [resolved] : []
    }
    return []
  }, [resolvedGroups, resolvedActions, actionGroups, actions, context])

  // Ações destrutivas saem dos grupos e vão para uma caixa própria, no fim.
  const boxes = React.useMemo<ResolvedAction[][]>(() => {
    const regular = visibleGroups
      .map((group) => group.filter((action) => action.variant !== "destructive"))
      .filter((group) => group.length > 0)
    const destructive = visibleGroups
      .flat()
      .filter((action) => action.variant === "destructive")
    return destructive.length > 0 ? [...regular, destructive] : regular
  }, [visibleGroups])

  if (boxes.length === 0 && !header && !footer && !children) return null

  const defaultTrigger = (
    <Button
      variant="ghost"
      className="h-8 w-8 p-0"
      onClick={(e) => e.stopPropagation()}
    >
      <span className="sr-only">Abrir menu</span>
      <MoreHorizontal className="h-4 w-4" />
    </Button>
  )

  const runAction = (action: ResolvedAction) => {
    void action.onClick?.()
    onAction?.(action, context)
    setConfirmation(null)
    onOpenChange?.(false)
  }

  return (
    <Drawer
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setConfirmation(null)
        onOpenChange?.(nextOpen)
      }}
      showSwipeHandle
    >
      {trigger !== null && (
        <DrawerTrigger render={trigger ?? defaultTrigger} />
      )}
      <DrawerContent
        className={contentClassName}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="max-h-[calc(88dvh-12px)] overflow-y-auto overscroll-contain px-3.5 pt-1.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <div className="flex flex-col gap-3">
            {header && <div className="px-0.5 pb-0.5">{header}</div>}
            {children}
            {boxes.length > 0 && (
              <div>
                {label && (
                  <p className="mb-1.5 text-[11px] text-muted-foreground">
                    {label}
                  </p>
                )}
                {boxes.map((group, groupIndex) => (
                  <DrawerActionBox
                    key={groupIndex}
                    actions={group}
                    onRun={runAction}
                    onConfirm={setConfirmation}
                    className={groupIndex > 0 ? "mt-2" : undefined}
                  />
                ))}
              </div>
            )}
            {footer && (
              <div className="border-t border-border pt-2.5">{footer}</div>
            )}
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
