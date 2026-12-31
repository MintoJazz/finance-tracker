"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import type { NavItem, NavSubItem } from "./types"
import { isCurrentPath } from "./utils"

/** Navegação do menu: todas as telas à vista, com o grupo como título. */
export function NavSections({ items }: { items: NavItem[] }) {
  const pathname = usePathname()

  return items.map((item) =>
    item.items?.length ? (
      <SidebarGroup key={item.title} className="py-1">
        <SidebarGroupLabel>{item.title}</SidebarGroupLabel>
        <SidebarMenu className="gap-0.5">
          {item.items.map((subItem) => (
            <NavLink key={subItem.title} item={subItem} pathname={pathname} />
          ))}
        </SidebarMenu>
      </SidebarGroup>
    ) : (
      <SidebarGroup key={item.title} className="pb-1">
        <SidebarMenu>
          <NavLink item={item} pathname={pathname} />
        </SidebarMenu>
      </SidebarGroup>
    )
  )
}

function NavLink({
  item: { title, url, icon: Icon },
  pathname,
}: {
  item: Pick<NavItem | NavSubItem, "title" | "url" | "icon">
  pathname: string
}) {
  const isCurrent = isCurrentPath(pathname, url)
  const { setOpenMobile } = useSidebar()

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={isCurrent}
        aria-current={isCurrent ? "page" : undefined}
        onClick={() => setOpenMobile(false)}
        className="h-11 text-[15px] md:h-8 md:text-sm [&_svg]:text-muted-foreground data-active:[&_svg]:text-foreground"
        render={<Link href={url ?? "#"} />}
      >
        {Icon && <Icon />}
        <span>{title}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}
