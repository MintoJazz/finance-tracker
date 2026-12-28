"use client"

import * as React from "react"
import Link from "next/link"
import { ChevronRight, MoreHorizontal } from "lucide-react"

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
 * `DrawerHeader` → `Summary` → `Details` → `Links` → `Actions` → `DangerActions`.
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

function SectionLabel({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-1.5 flex items-center justify-between gap-2">
      <p className="text-[11px] text-muted-foreground">{children}</p>
      {action}
    </div>
  )
}

function SectionBox({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("overflow-hidden rounded-lg border border-border", className)} {...props} />
}

interface EntityDrawerSectionProps {
  label: string
  /** Ação sobre a seção inteira, à direita do rótulo (ex.: "Limpar"). */
  action?: React.ReactNode
  children: React.ReactNode
}

/** Seção com rótulo próprio, para o que não é resumo, detalhe, vínculo nem ação. */
function EntityDrawerSection({ label, action, children }: EntityDrawerSectionProps) {
  return (
    <section aria-label={label}>
      <SectionLabel action={action}>{label}</SectionLabel>
      <SectionBox>{children}</SectionBox>
    </section>
  )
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
 * Vínculos (DIR-UX-013): levam à página das entidades ligadas ao item
 * ----------------------------------------------------------------------------------------------*/

/** Filhos: `EntityDrawer.Link`. Sem nenhum, o bloco não aparece. */
function EntityDrawerLinks({ children }: { children?: React.ReactNode }) {
  if (React.Children.toArray(children).length === 0) return null

  return (
    <section>
      <SectionLabel>Vínculos</SectionLabel>
      <SectionBox>{children}</SectionBox>
    </section>
  )
}

interface EntityDrawerLinkProps {
  /** Imagem da entidade em 32px (`EntityAvatar`). */
  media: React.ReactNode
  /** Relação, do ponto de vista do item aberto (ex.: "Carteira de origem"). */
  label: string
  name: string
  /** Sem página para abrir, o vínculo é só o cartão: sem seta e sem toque. */
  href?: string
}

/** Só desenha (DIR-FE-024): a gaveta de cada módulo decide o vínculo, o rótulo e o destino. */
function EntityDrawerLink({ media, label, name, href }: EntityDrawerLinkProps) {
  const { close } = React.useContext(EntityDrawerContext)
  const rowClassName = "flex min-h-11 items-center gap-2.5 border-b border-border px-3 py-2 last:border-b-0"
  const content = (
    <>
      {media}
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] leading-tight text-muted-foreground">{label}</span>
        <span className="line-clamp-2 text-[12.5px] leading-snug font-medium break-words text-foreground">
          {name}
        </span>
      </span>
      {href && <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />}
    </>
  )

  if (!href) return <div className={rowClassName}>{content}</div>

  return (
    <Link
      href={href}
      onClick={close}
      className={cn(
        rowClassName,
        "transition-colors outline-none hover:bg-muted/50 focus-visible:bg-muted/50 active:bg-muted"
      )}
    >
      {content}
    </Link>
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
  Section: EntityDrawerSection,
  Summary: EntityDrawerSummary,
  Details: EntityDrawerDetails,
  Detail: EntityDrawerDetail,
  Links: EntityDrawerLinks,
  Link: EntityDrawerLink,
  Actions: EntityDrawerActions,
  DangerActions: EntityDrawerDangerActions,
})
