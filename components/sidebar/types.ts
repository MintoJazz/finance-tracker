import type { Action, ActionIcon } from "@/types/actions.types"

export type SidebarIcon = ActionIcon

export type SidebarAction<TContext = unknown> = Action<TContext>

export interface SwitcherOption {
  id: string
  title: string
  subtitle?: string
  logo?: SidebarIcon
  shortcut?: string
}

export interface NavCollapsibleSubItem {
  title: string
  url: string
  /** No desktop, onde o grupo é só um título e a tela aparece com ícone. */
  icon?: SidebarIcon
}

export interface NavCollapsibleItem {
  title: string
  url?: string
  icon?: SidebarIcon
  /** Grupo já aberto na carga. O item atual vem do endereço, não daqui. */
  defaultOpen?: boolean
  items?: NavCollapsibleSubItem[]
  actions?: SidebarAction<NavCollapsibleItem>[]
}

export interface NavOptionItem {
  id?: string
  title: string
  url: string
  icon?: SidebarIcon
  actions?: SidebarAction<NavOptionItem>[]
}

export interface SidebarUserProfile {
  name: string
  subtitle: string
  avatar?: string
  fallback?: string
}
