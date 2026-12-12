"use client"

import * as React from "react"
import { MoreHorizontal } from "lucide-react"

import { DrawerActionBox } from "@/components/actions/drawer-action-box"
import { resolveActions } from "@/components/actions/resolve"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerTrigger } from "@/components/ui/drawer"
import { cn } from "@/lib/utils"
import type { ActionInput, ResolvedAction } from "@/types/actions.types"
import { DrawerHeader } from "./drawer-header"

/* ------------------------------------------------------------------------------------------------
 * Raiz
 * ----------------------------------------------------------------------------------------------*/

interface EntityDrawerRootProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** `null`: abre só por `open` (lista mobile). Omitido: botão "⋯" padrão. */
  trigger?: React.ReactElement | null
  children?: React.ReactNode
}

const EntityDrawerContext = React.createContext<{ close: () => void }>({ close: () => {} })

/**
 * Gaveta do item, montada por composição, nesta ordem:
 * `DrawerHeader` → `Summary` → `Details` → `Actions` → `DangerActions`.
 */
function EntityDrawerRoot({ open, onOpenChange, trigger, children }: EntityDrawerRootProps) {
  const close = React.useCallback(() => onOpenChange?.(false), [onOpenChange])

  return (
    <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
      {trigger !== null && (
        <DrawerTrigger
          render={
            trigger ?? (
              <Button variant="ghost" className="h-8 w-8 p-0" onClick={(e) => e.stopPropagation()}>
                <span className="sr-only">Abrir menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            )
          }
        />
      )}
      <DrawerContent onClick={(e) => e.stopPropagation()}>
        <EntityDrawerContext.Provider value={{ close }}>
          <div className="max-h-[calc(88dvh-12px)] overflow-y-auto overscroll-contain px-3.5 pt-1.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            <div className="flex flex-col gap-3">{children}</div>
          </div>
        </EntityDrawerContext.Provider>
      </DrawerContent>
    </Drawer>
  )
}

/* ------------------------------------------------------------------------------------------------
 * Seções (alinhadas à esquerda, em caixas com borda)
 * ----------------------------------------------------------------------------------------------*/

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="mb-1.5 text-[11px] text-muted-foreground">{children}</p>
}

function SectionBox({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("overflow-hidden rounded-lg border border-border", className)} {...props} />
}

/** Complemento do valor do cabeçalho (ex.: usado × limite, pago × em aberto). Nunca o repete. */
function EntityDrawerSummary({ children }: { children: React.ReactNode }) {
  return (
    <section>
      <SectionLabel>Resumo</SectionLabel>
      <SectionBox>{children}</SectionBox>
    </section>
  )
}

/** Tudo o que a linha omitiu (DIR-UX-012). Filhos: `EntityDrawer.Detail`. */
function EntityDrawerDetails({ children }: { children: React.ReactNode }) {
  return (
    <section>
      <SectionLabel>Detalhes</SectionLabel>
      <SectionBox>
        <dl>{children}</dl>
      </SectionBox>
    </section>
  )
}

function EntityDrawerDetail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 border-b border-border px-3 py-[7px] text-xs last:border-b-0">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right break-words text-foreground">{children}</dd>
    </div>
  )
}

/* ------------------------------------------------------------------------------------------------
 * Ações
 * ----------------------------------------------------------------------------------------------*/

interface EntityDrawerActionsProps<TContext> {
  actions: ActionInput<TContext>
  /** Sem contexto (gaveta sem item), nada é mostrado. */
  context: TContext | undefined
}

function useResolved<TContext>(
  actions: ActionInput<TContext>,
  context: TContext | undefined,
  destructive: boolean
): ResolvedAction[] {
  return React.useMemo(() => {
    if (context === undefined) return []
    return resolveActions(actions, context).filter(
      (action) => (action.variant === "destructive") === destructive
    )
  }, [actions, context, destructive])
}

function useRunAction() {
  const { close } = React.useContext(EntityDrawerContext)
  return React.useCallback(
    (action: ResolvedAction) => {
      void action.onClick?.()
      close()
    },
    [close]
  )
}

/** Ações comuns do item. As destrutivas do mesmo catálogo ficam de fora (vão para `DangerActions`). */
function EntityDrawerActions<TContext>({ actions, context }: EntityDrawerActionsProps<TContext>) {
  const resolved = useResolved(actions, context, false)
  const run = useRunAction()
  if (resolved.length === 0) return null

  return (
    <section>
      <SectionLabel>Ações</SectionLabel>
      <DrawerActionBox actions={resolved} onRun={run} />
    </section>
  )
}

/** Ações destrutivas do mesmo catálogo, numa caixa à parte, no fim. */
function EntityDrawerDangerActions<TContext>({ actions, context }: EntityDrawerActionsProps<TContext>) {
  const resolved = useResolved(actions, context, true)
  const run = useRunAction()
  if (resolved.length === 0) return null

  return <DrawerActionBox actions={resolved} onRun={run} className="-mt-1" />
}

export const EntityDrawer = Object.assign(EntityDrawerRoot, {
  Header: DrawerHeader,
  Summary: EntityDrawerSummary,
  Details: EntityDrawerDetails,
  Detail: EntityDrawerDetail,
  Actions: EntityDrawerActions,
  DangerActions: EntityDrawerDangerActions,
})
