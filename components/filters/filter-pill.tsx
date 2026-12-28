"use client"

import type { ComponentProps } from "react"
import { ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { ResolvedFilter } from "@/types/url-filters.types"

interface FilterPillProps extends ComponentProps<typeof Button> {
  filter: ResolvedFilter
}

/** O ícone é sempre o do filtro; o texto é o tipo ou, com o filtro ativo, o valor atual. */
export function FilterPill({ filter, className, ...props }: FilterPillProps) {
  const Icon = filter.icon

  return (
    <Button
      type="button"
      variant="outline"
      data-active={filter.isActive || undefined}
      aria-label={
        filter.isActive ? `${filter.label}: ${filter.text}` : filter.label
      }
      className={cn(
        "max-w-56 rounded-full px-3 text-xs data-active:border-foreground/50 data-active:bg-muted dark:data-active:border-foreground/50 dark:data-active:bg-muted",
        className
      )}
      {...props}
    >
      <Icon
        className={cn("size-3.5", !filter.isActive && "text-muted-foreground")}
      />
      <span className="truncate">{filter.text}</span>
      <ChevronDown aria-hidden className="size-3.5 text-muted-foreground" />
    </Button>
  )
}
