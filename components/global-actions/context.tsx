"use client"

import * as React from "react"
import { resolveActions } from "@/components/actions/resolve"
import type { ActionInput, ResolvedAction } from "@/types/actions.types"

interface GlobalActionsControls {
  register: (sourceId: string, actions: ResolvedAction[]) => void
  unregister: (sourceId: string) => void
}

interface GlobalActionsContextValue {
  /** Ações visíveis: as padrão primeiro, depois as da página na ordem registrada. */
  actions: ResolvedAction[]
  /** As padrão, iguais em todas as páginas. */
  defaults: ResolvedAction[]
  /** Só as da página atual. */
  page: ResolvedAction[]
}

export interface UseGlobalActionsOptions<TContext> {
  context?: TContext
  /** Quando false (ex.: entidade ainda carregando), nenhuma ação é registrada. */
  enabled?: boolean
}

// Dois contextos: quem registra ações (páginas) não deve re-renderizar
// quando a lista muda, senão ações recriadas a cada render gerariam loop.
const GlobalActionsContext =
  React.createContext<GlobalActionsContextValue | null>(null)
const GlobalActionsControlsContext =
  React.createContext<GlobalActionsControls | null>(null)

const NO_ACTIONS: ResolvedAction[] = []

export function GlobalActionsProvider({
  children,
  defaultActions = NO_ACTIONS,
}: {
  children: React.ReactNode
  defaultActions?: ResolvedAction[]
}) {
  const [registered, setRegistered] = React.useState<
    Record<string, ResolvedAction[]>
  >({})

  const register = React.useCallback(
    (sourceId: string, actions: ResolvedAction[]) =>
      setRegistered((prev) => ({ ...prev, [sourceId]: actions })),
    []
  )

  const unregister = React.useCallback(
    (sourceId: string) =>
      setRegistered((prev) => {
        if (!(sourceId in prev)) return prev
        const rest = { ...prev }
        delete rest[sourceId]
        return rest
      }),
    []
  )

  const value = React.useMemo<GlobalActionsContextValue>(() => {
    const registeredActions = Object.values(registered).flat()
    const defaultIds = new Set(defaultActions.map((action) => action.id))
    const overrides = new Map<string, ResolvedAction>()
    const extra: ResolvedAction[] = []

    for (const action of registeredActions) {
      const targetId = action.globalId ?? action.id
      if (defaultIds.has(targetId)) {
        overrides.set(targetId, action)
      } else {
        extra.push(action)
      }
    }

    // Uma página pode "sobrescrever" uma ação padrão via `globalId` (ou mesmo `id`):
    // mantém a aparência da padrão e troca apenas o comportamento.
    const merged = defaultActions.map((action) => {
      const override = overrides.get(action.id)
      if (!override) return action
      return {
        ...action,
        href: override.href,
        onClick: override.onClick,
        disabled: override.disabled,
      }
    })

    return { actions: [...merged, ...extra], defaults: merged, page: extra }
  }, [registered, defaultActions])

  const controls = React.useMemo(
    () => ({ register, unregister }),
    [register, unregister]
  )

  return (
    <GlobalActionsControlsContext.Provider value={controls}>
      <GlobalActionsContext.Provider value={value}>
        {children}
      </GlobalActionsContext.Provider>
    </GlobalActionsControlsContext.Provider>
  )
}

export function useGlobalActionsContext() {
  const ctx = React.useContext(GlobalActionsContext)
  if (!ctx) {
    throw new Error(
      "useGlobalActionsContext deve ser usado dentro de GlobalActionsProvider"
    )
  }
  return ctx
}

function getResolvedSignature(actions: ResolvedAction[]): string {
  return actions
    .map(
      (action) =>
        `${action.id}|${action.globalId ?? ""}|${typeof action.label === "string" ? action.label : ""}|${action.href ?? ""}|${action.disabled ? "1" : "0"}|${action.variant ?? ""}|${action.featured ? "1" : "0"}|${action.tone ?? ""}|${action.active ? "1" : "0"}|${action.count ?? ""}`
    )
    .join("::")
}

/**
 * Registra ações estáticas da página atual no GlobalActionsProvider,
 * resolvendo `hidden`, `disabled`, `href` e `onClick` contra `context`.
 * Removidas automaticamente ao desmontar.
 */
export function useGlobalActions<TContext = void>(
  actions: ActionInput<TContext>,
  options?: UseGlobalActionsOptions<TContext>
) {
  const controls = React.useContext(GlobalActionsControlsContext)
  if (!controls) {
    throw new Error(
      "useGlobalActions deve ser usado dentro de GlobalActionsProvider"
    )
  }
  const { register, unregister } = controls
  const sourceId = React.useId()
  const enabled = options?.enabled ?? true
  const context = options?.context as TContext

  const contextRef = React.useRef<TContext>(context)
  const lastSignatureRef = React.useRef<string | null>(null)

  React.useEffect(() => {
    contextRef.current = context
    const resolved = enabled
      ? resolveActions(actions, context, { contextRef })
      : []
    const signature = getResolvedSignature(resolved)
    if (lastSignatureRef.current === signature) return
    lastSignatureRef.current = signature
    register(sourceId, resolved)
  })

  React.useEffect(
    () => () => {
      lastSignatureRef.current = null
      unregister(sourceId)
    },
    [unregister, sourceId]
  )
}
