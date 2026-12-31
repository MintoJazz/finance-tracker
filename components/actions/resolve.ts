import type {
  Action,
  ActionInput,
  ResolvedAction,
} from "@/types/actions.types"

export interface ResolveActionsOptions<TContext> {
  /**
   * Quando informado, `onClick` lê o contexto mais recente deste ref no momento do clique,
   * permitindo manter handlers atualizados sem re-registrar ações no provider global.
   */
  contextRef?: { current: TContext }
}

export function normalizeActionList<TContext>(
  input?: ActionInput<TContext>
): Action<TContext>[] {
  if (!input) return []
  return Array.isArray(input) ? input : Object.values(input)
}

/**
 * Resolve uma lista ou catálogo de `Action<TContext>` contra um `context`,
 * filtrando ações ocultas e avaliando `disabled`, `href` e `onClick`.
 */
export function resolveActions<TContext>(
  input: ActionInput<TContext> | undefined,
  context: TContext,
  options?: ResolveActionsOptions<TContext>
): ResolvedAction[] {
  const list = normalizeActionList(input)
  if (list.length === 0) return []

  const contextRef = options?.contextRef

  return list.flatMap((action) => {
    const isHidden =
      typeof action.hidden === "function"
        ? action.hidden(context)
        : Boolean(action.hidden)

    if (isHidden) return []

    const disabled =
      typeof action.disabled === "function"
        ? action.disabled(context)
        : action.disabled

    // Desabilitada não leva link: um `<a>` continuaria clicável
    const href = disabled
      ? undefined
      : typeof action.href === "function"
        ? action.href(context)
        : action.href

    const onClick = action.onClick
      ? () =>
          action.onClick?.(contextRef ? contextRef.current : context)
      : undefined

    const active =
      typeof action.active === "function"
        ? action.active(context)
        : action.active

    const count =
      typeof action.count === "function"
        ? action.count(context)
        : action.count

    return [
      {
        id: action.id,
        globalId: action.globalId,
        label: action.label,
        icon: action.icon,
        href,
        shortcut: action.shortcut,
        disabled,
        onClick,
        variant: action.variant,
        separatorBefore: action.separatorBefore,
        confirmTitle: action.confirmTitle,
        confirmDescription: action.confirmDescription,
        active,
        count,
        featured: action.featured,
        tone: action.tone,
      } satisfies ResolvedAction,
    ]
  })
}

/**
 * Resolve grupos de ações contra um `context`, descartando grupos vazios.
 */
export function resolveActionGroups<TContext>(
  groups: Action<TContext>[][] | undefined,
  context: TContext,
  options?: ResolveActionsOptions<TContext>
): ResolvedAction[][] {
  if (!groups || groups.length === 0) return []
  return groups
    .map((group) => resolveActions(group, context, options))
    .filter((group) => group.length > 0)
}
