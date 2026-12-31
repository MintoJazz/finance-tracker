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
} from "@/components/ui/sidebar"
import type { NavCollapsibleItem, NavCollapsibleSubItem } from "./types"
import { isCurrentPath } from "./utils"

/** Navegação do desktop: todas as telas à vista, com o grupo como título. */
export function NavSections({ items }: { items: NavCollapsibleItem[] }) {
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
  item: Pick<NavCollapsibleItem | NavCollapsibleSubItem, "title" | "url" | "icon">
  pathname: string
}) {
  const isCurrent = isCurrentPath(pathname, url)

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={isCurrent}
        aria-current={isCurrent ? "page" : undefined}
        className="[&_svg]:text-muted-foreground data-active:[&_svg]:text-foreground"
        render={<Link href={url ?? "#"} />}
      >
        {Icon && <Icon />}
        <span>{title}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}
