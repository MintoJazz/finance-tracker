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

export interface NavSubItem {
  title: string
  url: string
  icon?: SidebarIcon
}

export interface NavItem {
  title: string
  url?: string
  icon?: SidebarIcon
  items?: NavSubItem[]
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
