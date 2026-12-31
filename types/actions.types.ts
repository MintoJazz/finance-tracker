import type { ComponentType, ReactElement, ReactNode } from "react"

export type ActionIcon = ComponentType<{ className?: string }>

/**
 * Definição estática e agnóstica de uma ação de menu ou página.
 * Recebe apenas um `TContext` (que pode ser `void`, só callbacks, ou `{ item, ...handlers }`),
 * sem acoplamento a tabela ou `Row<TData>`.
 */
export interface Action<TContext = void> {
  id: string
  /**
   * Quando registrada no GlobalActionsProvider, substitui a ação padrão com este id
   * (ex.: `"pay"` ou `"receive"`), mantendo o `id` original em menus comuns.
   */
  globalId?: string
  label: string | ReactNode
  icon?: ActionIcon | ReactNode
  href?: string | ((context: TContext) => string)
  shortcut?: string
  hidden?: boolean | ((context: TContext) => boolean)
  disabled?: boolean | ((context: TContext) => boolean)
  onClick?: (context: TContext) => void | Promise<void>
  variant?: "default" | "destructive"
  separatorBefore?: boolean
  confirmTitle?: string
  confirmDescription?: string
  /** O que a ação abre já está aberto: o botão do cabeçalho fica marcado, e clicar nele fecha. */
  active?: boolean | ((context: TContext) => boolean)
  /** Quantidade mostrada ao lado do texto no cabeçalho. */
  count?: number | ((context: TContext) => number)
  /** No drawer mobile global, aparece como bloco vertical em destaque. */
  featured?: boolean
  /** Tom de destaque para ações `featured` (cor do ícone e da borda). */
  tone?: "positive" | "negative"
}

export type ActionCatalog<TContext = void> = Record<string, Action<TContext>>

export type ActionInput<TContext = void> =
  | Action<TContext>[]
  | ActionCatalog<TContext>

/**
 * Ação já avaliada contra um `context` (pronta para renderização).
 * Consumida por ActionsMenu, ActionsDrawer, QuickActions e GlobalActionsProvider.
 */
export interface ResolvedAction {
  id: string
  globalId?: string
  label: string | ReactNode
  icon?: ActionIcon | ReactNode
  href?: string
  shortcut?: string
  disabled?: boolean
  onClick?: () => void | Promise<void>
  variant?: "default" | "destructive"
  separatorBefore?: boolean
  confirmTitle?: string
  confirmDescription?: string
  active?: boolean
  count?: number
  featured?: boolean
  tone?: "positive" | "negative"
}

export interface ActionsMenuProps<TContext = void> {
  actions?: ActionInput<TContext>
  actionGroups?: Action<TContext>[][]
  resolvedActions?: ResolvedAction[]
  resolvedGroups?: ResolvedAction[][]
  context?: TContext
  onAction?: (action: ResolvedAction, context?: TContext) => void
  trigger?: ReactElement
  children?: ReactNode
  label?: string | ReactNode
  header?: ReactNode
  footer?: ReactNode
  side?: "top" | "right" | "bottom" | "left"
  align?: "start" | "center" | "end"
  sideOffset?: number
  contentClassName?: string
}
