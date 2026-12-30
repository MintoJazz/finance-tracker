"use client"

import * as React from "react"
import { NavMain } from "@/components/sidebar/nav-main"
import { UserMenu } from "@/components/sidebar/user-menu"
import { ContextSwitcher } from "@/components/sidebar/context-switcher"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"
import { sidebarConfig } from "./config"
import type { SwitcherOption, SidebarUserProfile } from "./types"
import { NavSecondary } from "./nav-secondary"

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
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
  ...props
}: AppSidebarProps) {
  const [, startTransition] = React.useTransition()
  const { setOpenMobile } = useSidebar()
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

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <ContextSwitcher
          {...switcher}
          options={options}
          value={activeOptionId}
          onValueChange={handleValueChange}
        />
      </SidebarHeader>
      <SidebarContent>
        <NavMain {...navMain} />
        {/* <NavProjects {...projects} /> */}
        {navSecondary.items.length > 0 && <NavSecondary {...navSecondary} className="mt-auto" />}
      </SidebarContent>
      <SidebarFooter>
        <UserMenu
          profile={userProfile ?? user.profile}
          actionGroups={user.actionGroups}
          onLogout={onLogout}
        />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
