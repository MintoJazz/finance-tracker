import React from "react"
import Link from "next/link"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Crumb } from "./types"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

interface Props {
  trail: Crumb[]
  /** Deixa só a seção, quando a tela já mostra o próprio nome. */
  isSectionOnly?: boolean
  className?: string
}

export function HeaderBreadcrumb({ trail, isSectionOnly = false, className }: Props) {
  return (
    <Breadcrumb className={className}>
      <BreadcrumbList className="flex-nowrap">
        {trail.map((crumb, index) => {
          const isLast = index === trail.length - 1
          const revealClass = cn(
            "transition-[opacity,translate] duration-200 motion-reduce:transition-none",
            isSectionOnly && "invisible translate-y-1 opacity-0"
          )

          return (
            <React.Fragment key={crumb.key}>
              <BreadcrumbItem className={cn(isLast ? "min-w-0" : "shrink-0", index > 0 && revealClass)}>
                {isLast ? (
                  crumb.label ? (
                    <BreadcrumbPage className="truncate font-semibold text-foreground">
                      {crumb.label}
                    </BreadcrumbPage>
                  ) : (
                    <Skeleton className="h-4 w-24" />
                  )
                ) : (
                  crumb.label ? (
                    <BreadcrumbLink render={<Link href={crumb.href} />}>
                      {crumb.label}
                    </BreadcrumbLink>
                  ) : (
                    <Skeleton className="h-4 w-24" />
                  )
                )}
              </BreadcrumbItem>
              {!isLast && <BreadcrumbSeparator className={revealClass} />}
            </React.Fragment>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
