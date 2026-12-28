"use client"

import { useState } from "react"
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
import { FilterPill } from "./filter-pill"
import type { FilterBarProps } from "./types"

function FilterPopover({ filter }: { filter: ResolvedFilter }) {
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<FilterPill filter={filter} />} />
      <PopoverContent
        align="start"
        aria-label={filter.label}
        className={cn(filter.options && "w-auto min-w-52 p-1")}
      >
        <FilterContent filter={filter} close={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  )
}

/** Busca com uma pílula por filtro, cada uma com o seu popover. */
export function FilterBarDesktop({
  search,
  onSearchChange,
  searchPlaceholder,
  filters,
  hasAny,
  clear,
  className,
}: FilterBarProps) {
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      <SearchInput
        value={search}
        onChange={onSearchChange}
        placeholder={searchPlaceholder}
        className="w-auto min-w-50 flex-1"
      />
      {filters.map((filter) => (
        <FilterPopover key={filter.name} filter={filter} />
      ))}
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
