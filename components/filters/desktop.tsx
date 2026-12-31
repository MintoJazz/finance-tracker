"use client"

import { useState, type ReactNode } from "react"
import { FilterBadge } from "@/components/filter-badges-carousel"
import { SearchInput } from "@/components/search-input"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import type { ResolvedFilter } from "@/types/url-filters.types"
import { FilterContent } from "./filter-content"
import { filterAriaLabel, toFilterBadge } from "./filter-badge"
import type { FilterBarProps } from "./types"

function FilterPopover({ filter }: { filter: ResolvedFilter }) {
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <FilterBadge
        {...toFilterBadge(filter)}
        trigger={<PopoverTrigger aria-label={filterAriaLabel(filter)} />}
      />
      <PopoverContent
        align="start"
        aria-label={filter.label}
        className={cn("w-auto", filter.options && "min-w-52 p-1")}
      >
        <FilterContent filter={filter} close={() => setOpen(false)} variant="menu" />
      </PopoverContent>
    </Popover>
  )
}

type FilterBarDesktopProps = Omit<FilterBarProps, "search" | "onSearchChange"> &
  Partial<Pick<FilterBarProps, "search" | "onSearchChange">> & {
    /** Etiquetas de ligar e desligar, depois dos filtros. */
    children?: ReactNode
  }

/** Busca, quando há, com uma etiqueta por filtro, cada uma com o seu popover. */
export function FilterBarDesktop({
  search,
  onSearchChange,
  searchPlaceholder,
  filters,
  hasAny,
  clear,
  className,
  children,
}: FilterBarDesktopProps) {
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {onSearchChange && (
        <SearchInput
          value={search}
          onChange={onSearchChange}
          placeholder={searchPlaceholder}
          className="w-auto min-w-40 flex-1"
        />
      )}
      {filters.map((filter) => (
        <FilterPopover key={filter.name} filter={filter} />
      ))}
      {children}
      {hasAny && (
        <Button
          type="button"
          variant="ghost"
          onClick={clear}
          className="px-2 text-xs text-muted-foreground"
        >
          Limpar
        </Button>
      )}
    </div>
  )
}
