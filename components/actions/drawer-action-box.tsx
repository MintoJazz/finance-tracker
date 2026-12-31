"use client"

import * as React from "react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { DrawerClose } from "@/components/ui/drawer"
import { cn } from "@/lib/utils"
import type { ResolvedAction } from "@/types/actions.types"
import { renderActionIcon } from "./menu"

interface DrawerActionBoxProps {
  actions: readonly ResolvedAction[]
  /** Executa a ação (botão sem `href`) ou registra a navegação (com `href`). */
  onRun: (action: ResolvedAction) => void
  /** Ação com `confirmTitle`: quem abre a gaveta decide como confirmar. */
  onConfirm?: (action: ResolvedAction) => void
  /** Deixa a gaveta aberta ao executar. */
  keepOpen?: boolean
  className?: string
}

/**
 * Caixa com borda e uma ação por linha, dentro de uma gaveta. Fecha a gaveta ao executar, a não ser com `keepOpen`.
 * Usada pela `ActionsDrawer` e pela `EntityDrawer`.
 */
export function DrawerActionBox({ actions, onRun, onConfirm, keepOpen = false, className }: DrawerActionBoxProps) {
  if (actions.length === 0) return null

  return (
    <div className={cn("overflow-hidden rounded-lg border border-border", className)}>
      {actions.map((action, index) => {
        const destructive = action.variant === "destructive"
        const content = (
          <Button
            variant="ghost"
            disabled={action.disabled}
            className={cn(
              "h-auto min-h-10 w-full justify-start gap-2.5 rounded-none border-0 px-3 py-[9px] text-left transition-colors",
              destructive
                ? "text-destructive hover:bg-destructive/10 hover:text-destructive"
                : "text-foreground hover:bg-muted/60"
            )}
            onClick={(e) => {
              if (action.confirmTitle) {
                e.preventDefault()
                onConfirm?.(action)
              } else if (!action.href) {
                onRun(action)
              }
            }}
          >
            <span
              className={cn(
                "flex size-4 shrink-0 items-center justify-center",
                destructive ? "text-destructive" : "text-muted-foreground"
              )}
            >
              {renderActionIcon(action.icon, "size-4")}
            </span>
            <span className="block truncate text-[12.5px] font-normal">{action.label}</span>
          </Button>
        )

        return (
          <React.Fragment key={action.id ?? index}>
            {index > 0 && <div className="h-px w-full bg-border" />}
            {action.confirmTitle || (keepOpen && !action.href) ? (
              content
            ) : keepOpen && action.href ? (
              <Link href={action.href} className="block w-full">
                {content}
              </Link>
            ) : (
              <DrawerClose
                nativeButton={!action.href}
                render={
                  action.href ? (
                    <Link href={action.href} className="block w-full">
                      {content}
                    </Link>
                  ) : (
                    content
                  )
                }
                onClick={(e) => {
                  e.stopPropagation()
                  if (action.href) onRun(action)
                }}
              />
            )}
          </React.Fragment>
        )
      })}
    </div>
  )
}
