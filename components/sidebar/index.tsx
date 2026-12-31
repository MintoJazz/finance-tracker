"use client"

import * as React from "react"
import { MenuPanel } from "@/components/desktop-shell"
import { NavMain } from "@/components/sidebar/nav-main"
import { NavSections } from "@/components/sidebar/nav-sections"
import { UserMenu } from "@/components/sidebar/user-menu"
import { ContextSwitcher } from "@/components/sidebar/context-switcher"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar"
import { sidebarConfig } from "./config"
import type { SwitcherOption, SidebarUserProfile } from "./types"
import { NavSecondary } from "./nav-secondary"

interface AppSidebarProps {
  /** Opções do seletor no topo. Sem opções, usa as de `sidebarConfig`. */
  switcherOptions?: SwitcherOption[]
  /** `id` da opção selecionada. */
  activeOptionId?: string
  /** Perfil exibido no rodapé. Sem perfil, usa o de `sidebarConfig`. */
  userProfile?: SidebarUserProfile
  /** Chamado ao escolher outra opção no seletor. */
  onSwitchOption?: (option: SwitcherOption) => void | Promise<void>
  /** Chamado pela ação "logout" do menu do usuário. */
  onLogout?: () => void | Promise<void>
}

/** Sidebar agnóstica de domínio: dados e callbacks chegam por props (`DIR-FE-031`). */
export function AppSidebar({
  switcherOptions,
  activeOptionId,
  userProfile,
  onSwitchOption,
  onLogout,
}: AppSidebarProps) {
  const [, startTransition] = React.useTransition()
  const { isMobile, setOpenMobile } = useSidebar()
  const { navMain, navSecondary, switcher, user } = sidebarConfig

  const options = switcherOptions && switcherOptions.length > 0 ? switcherOptions : switcher.options

  const handleValueChange = React.useCallback(
    (option: SwitcherOption) => {
      if (!onSwitchOption || option.id === activeOptionId) return
      setOpenMobile(false)
      startTransition(async () => {
        await onSwitchOption(option)
      })
    },
    [onSwitchOption, activeOptionId, setOpenMobile]
  )

  const header = (
    <ContextSwitcher
      {...switcher}
      options={options}
      value={activeOptionId}
      onValueChange={handleValueChange}
    />
  )
  const footer = (
    <UserMenu
      profile={userProfile ?? user.profile}
      actionGroups={user.actionGroups}
      onLogout={onLogout}
    />
  )
  const secondary = navSecondary.items.length > 0 && (
    <NavSecondary {...navSecondary} className="mt-auto" />
  )

  if (isMobile) {
    return (
      <Sidebar collapsible="offcanvas">
        <SidebarHeader>{header}</SidebarHeader>
        <SidebarContent>
          <NavMain {...navMain} />
          {secondary}
        </SidebarContent>
        <SidebarFooter>{footer}</SidebarFooter>
      </Sidebar>
    )
  }

  return (
    <MenuPanel>
      <SidebarHeader className="border-b p-1.5">{header}</SidebarHeader>
      <SidebarContent>
        <NavSections items={navMain.items} />
        {secondary}
      </SidebarContent>
      <SidebarFooter className="border-t p-1.5">{footer}</SidebarFooter>
    </MenuPanel>
  )
}
