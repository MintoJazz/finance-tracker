"use client"

import * as React from "react"
import Link from "next/link"
import { MoreHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type {
  ActionIcon,
  ActionsMenuProps,
  ResolvedAction,
} from "@/types/actions.types"
import { resolveActionGroups, resolveActions } from "./resolve"

const LAZY_NODE = Symbol.for("react.lazy")

/**
 * Elemento vindo de um Server Component chega embrulhado enquanto o módulo do ícone carrega. O React
 * sabe desenhar o embrulho como nó, mas ele não é um componente.
 */
const isLazyNode = (icon: object) =>
  "$$typeof" in icon && icon.$$typeof === LAZY_NODE

export function renderActionIcon(
  icon?: ActionIcon | React.ReactNode,
  className?: string
): React.ReactNode {
  if (!icon) return null
  if (React.isValidElement(icon)) return icon
  if (typeof icon === "object" && isLazyNode(icon)) return icon as React.ReactNode
  if (
    typeof icon === "function" ||
    (typeof icon === "object" && icon !== null)
  ) {
    const IconComponent = icon as ActionIcon
    return <IconComponent className={className} />
  }
  return icon
}

export function ActionsMenu<TContext = void>({
  actions,
  actionGroups,
  resolvedActions,
  resolvedGroups,
  context,
  onAction,
  trigger,
  children,
  label,
  header,
  footer,
  side,
  align = "end",
  sideOffset = 4,
  contentClassName,
}: ActionsMenuProps<TContext>) {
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

  if (visibleGroups.length === 0 && !header && !footer) return null

  const defaultTrigger = (
    <Button
      variant="ghost"
      className="h-8 w-8 p-0"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <span className="sr-only">Abrir menu</span>
      <MoreHorizontal className="h-4 w-4" />
    </Button>
  )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={trigger ?? defaultTrigger}>
        {children}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        side={side}
        align={align}
        sideOffset={sideOffset}
        className={contentClassName ?? "w-fit"}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        {header && (
          <DropdownMenuGroup>
            <DropdownMenuLabel className="p-0 font-normal">
              {header}
            </DropdownMenuLabel>
          </DropdownMenuGroup>
        )}

        {visibleGroups.map((group, groupIndex) => (
          <React.Fragment key={groupIndex}>
            {(groupIndex > 0 || Boolean(header)) && <DropdownMenuSeparator />}
            <DropdownMenuGroup>
              {groupIndex === 0 && label && (
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                  {label}
                </DropdownMenuLabel>
              )}
              {group.map((action, actionIndex) => {
                const showSeparator =
                  Boolean(action.separatorBefore) && actionIndex > 0

                return (
                  <React.Fragment key={action.id ?? actionIndex}>
                    {showSeparator && <DropdownMenuSeparator />}
                    <DropdownMenuItem
                      variant={action.variant}
                      disabled={action.disabled}
                      render={
                        action.href ? <Link href={action.href} /> : undefined
                      }
                      onClick={() => {
                        void action.onClick?.()
                        onAction?.(action, context)
                      }}
                      className={
                        action.variant === "destructive"
                          ? "text-destructive focus:text-destructive"
                          : undefined
                      }
                    >
                      {renderActionIcon(action.icon)}
                      <span>{action.label}</span>
                      {action.shortcut && (
                        <DropdownMenuShortcut>
                          {action.shortcut}
                        </DropdownMenuShortcut>
                      )}
                    </DropdownMenuItem>
                  </React.Fragment>
                )
              })}
            </DropdownMenuGroup>
          </React.Fragment>
        ))}

        {footer && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>{footer}</DropdownMenuGroup>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
