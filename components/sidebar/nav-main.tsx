"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ActionsMenu } from "@/components/actions/menu"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { ChevronRightIcon, MoreHorizontalIcon } from "lucide-react"
import type { ResolvedAction } from "@/types/actions.types"
import type { NavCollapsibleItem } from "./types"
import { isCurrentPath } from "./utils"

interface NavMainProps {
  label?: string
  items: NavCollapsibleItem[]
  onItemAction?: (
    action: ResolvedAction,
    item: NavCollapsibleItem
  ) => void
}

export function NavMain({ label, items, onItemAction }: NavMainProps) {
  const pathname = usePathname()
  const { isMobile, setOpenMobile } = useSidebar()

  return (
    <SidebarGroup>
      {label && <SidebarGroupLabel>{label}</SidebarGroupLabel>}
      <SidebarMenu>
        {items.map((item) => {
          const Icon = item.icon
          const hasSubItems = Boolean(item.items && item.items.length > 0)
          const hasActions = Boolean(item.actions && item.actions.length > 0)

          if (!hasSubItems) {
            const isCurrent = isCurrentPath(pathname, item.url)

            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  tooltip={item.title}
                  isActive={isCurrent}
                  aria-current={isCurrent ? "page" : undefined}
                  onClick={() => setOpenMobile(false)}
                  render={<Link href={item.url ?? "#"} />}
                >
                  {Icon && <Icon />}
                  <span>{item.title}</span>
                </SidebarMenuButton>
                {hasActions && item.actions && (
                  <ActionsMenu
                    context={item}
                    actions={item.actions}
                    onAction={(action, ctx) => {
                      if (ctx) onItemAction?.(action, ctx)
                    }}
                    side={isMobile ? "bottom" : "right"}
                    align={isMobile ? "end" : "start"}
                    trigger={
                      <SidebarMenuAction
                        showOnHover
                        className="aria-expanded:bg-muted"
                      />
                    }
                  >
                    <MoreHorizontalIcon />
                    <span className="sr-only">Opções</span>
                  </ActionsMenu>
                )}
              </SidebarMenuItem>
            )
          }

          return <NavGroup key={item.title} item={item} pathname={pathname} />
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}

function NavGroup({ item, pathname }: { item: NavCollapsibleItem; pathname: string }) {
  const { isMobile, setOpenMobile, state } = useSidebar()
  const Icon = item.icon
  const currentUrl = item.items?.find((subItem) => isCurrentPath(pathname, subItem.url))?.url

  const [isOpen, setIsOpen] = React.useState(Boolean(item.defaultOpen || currentUrl))
  const [lastUrl, setLastUrl] = React.useState(currentUrl)

  // Chegar a uma tela do grupo o abre; depois disso, a pessoa pode fechá-lo.
  if (currentUrl && currentUrl !== lastUrl) {
    setLastUrl(currentUrl)
    setIsOpen(true)
  }

  if (state === "collapsed" && !isMobile) {
    return <NavGroupMenu item={item} currentUrl={currentUrl} />
  }

  return (
    <Collapsible
      open={isOpen}
      onOpenChange={setIsOpen}
      className="group/collapsible"
      render={<SidebarMenuItem />}
    >
      <CollapsibleTrigger render={<SidebarMenuButton tooltip={item.title} />}>
        {Icon && <Icon />}
        <span>{item.title}</span>
        <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-open/collapsible:rotate-90" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <SidebarMenuSub>
          {item.items?.map((subItem) => {
            const isCurrent = subItem.url === currentUrl

            return (
              <SidebarMenuSubItem key={subItem.title}>
                <SidebarMenuSubButton
                  isActive={isCurrent}
                  aria-current={isCurrent ? "page" : undefined}
                  onClick={() => setOpenMobile(false)}
                  render={<Link href={subItem.url} />}
                >
                  <span>{subItem.title}</span>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            )
          })}
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  )
}

/** Grupo na sidebar recolhida: só o ícone aparece, e as telas abrem num menu ao lado. */
function NavGroupMenu({ item, currentUrl }: { item: NavCollapsibleItem; currentUrl?: string }) {
  const [isMenuOpen, setIsMenuOpen] = React.useState(false)
  const Icon = item.icon

  return (
    <SidebarMenuItem>
      <DropdownMenu open={isMenuOpen} onOpenChange={setIsMenuOpen}>
        <DropdownMenuTrigger
          render={
            <SidebarMenuButton
              isActive={Boolean(currentUrl)}
              tooltip={{ children: item.title, hidden: isMenuOpen }}
            />
          }
        >
          {Icon && <Icon />}
          <span>{item.title}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="right" align="start" className="w-fit">
          <DropdownMenuGroup>
            <DropdownMenuLabel>{item.title}</DropdownMenuLabel>
            {item.items?.map((subItem) => (
              <DropdownMenuItem
                key={subItem.title}
                aria-current={subItem.url === currentUrl ? "page" : undefined}
                className="aria-[current=page]:bg-accent aria-[current=page]:font-medium aria-[current=page]:text-accent-foreground"
                render={<Link href={subItem.url} />}
              >
                <span>{subItem.title}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  )
}
