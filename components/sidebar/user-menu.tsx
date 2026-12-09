"use client"

import * as React from "react"
import { ActionsMenu } from "@/components/actions/menu"
import BalanceAvatar from "@/components/balance-avatar"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { ChevronsUpDownIcon } from "lucide-react"
import type { ResolvedAction } from "@/types/actions.types"
import type { SidebarAction, SidebarUserProfile } from "./types"

interface UserMenuProps {
  profile: SidebarUserProfile
  actionGroups?: SidebarAction<SidebarUserProfile>[][]
  /** Chamado pela ação com `id` "logout". */
  onLogout?: () => void | Promise<void>
}

export function UserMenu({ profile, actionGroups = [], onLogout }: UserMenuProps) {
  const { isMobile } = useSidebar()
  const [isPending, startTransition] = React.useTransition()

  const handleAction = React.useCallback(
    (action: ResolvedAction) => {
      if (action.id === "logout" && onLogout) {
        startTransition(async () => {
          await onLogout()
        })
      }
    },
    [onLogout]
  )

  const userSummary = (
    <>
      <BalanceAvatar
        name={profile.name}
        avatarUrl={profile.avatar}
        size="md"
        shape="circle"
      />
      <div className="grid flex-1 text-left text-sm leading-tight">
        <span className="truncate font-medium">{profile.name}</span>
        <span className="truncate text-xs">{profile.subtitle}</span>
      </div>
    </>
  )

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <ActionsMenu
          context={profile}
          actionGroups={actionGroups}
          onAction={handleAction}
          side={isMobile ? "bottom" : "right"}
          align="end"
          sideOffset={4}
          trigger={
            <SidebarMenuButton
              size="lg"
              className="aria-expanded:bg-muted"
              disabled={isPending}
            />
          }
          header={
            <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
              {userSummary}
            </div>
          }
        >
          {userSummary}
          <ChevronsUpDownIcon className="ml-auto size-4" />
        </ActionsMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}