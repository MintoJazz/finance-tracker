"use client"

import { useState } from "react"
import { ChevronRight, SlidersHorizontal } from "lucide-react"
import {
  DrawerList,
  DrawerListIcon,
  drawerListItemClassName,
} from "@/components/drawer-list"
import { FilterBadgesCarousel } from "@/components/filter-badges-carousel"
import { SearchInput } from "@/components/search-input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import { InputGroupButton } from "@/components/ui/input-group"
import { cn } from "@/lib/utils"
import type { FiltersControl, ResolvedFilter } from "@/types/url-filters.types"
import { FilterContent } from "./filter-content"
import { filterAriaLabel, toFilterBadge } from "./filter-badge"
import type { FilterBarProps } from "./types"

interface FilterSectionDrawerProps {
  filter: ResolvedFilter
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Gaveta de um filtro. Dentro do conteúdo de outra gaveta, empilha sobre ela. */
function FilterSectionDrawer({
  filter,
  open,
  onOpenChange,
}: FilterSectionDrawerProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{filter.label}</DrawerTitle>
        </DrawerHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <FilterContent
            filter={filter}
            close={() => onOpenChange(false)}
            variant="list"
          />
        </div>
      </DrawerContent>
    </Drawer>
  )
}

/** Uma gaveta por filtro, com uma só aberta. */
function useSectionDrawers(filters: ResolvedFilter[]) {
  const [openName, setOpenName] = useState<string | null>(null)

  return {
    openSection: setOpenName,
    sections: filters.map((filter) => (
      <FilterSectionDrawer
        key={filter.name}
        filter={filter}
        open={openName === filter.name}
        onOpenChange={(open) => setOpenName(open ? filter.name : null)}
      />
    )),
  }
}

/** Gaveta central: uma linha por filtro, e cada linha empilha a gaveta da sua seção. */
function FiltersDrawer({
  filters,
  activeCount,
  hasAny,
  clear,
}: Pick<FiltersControl, "filters" | "activeCount" | "hasAny" | "clear">) {
  const { openSection, sections } = useSectionDrawers(filters)

  return (
    <Drawer showSwipeHandle>
      <DrawerTrigger
        render={
          <InputGroupButton
            type="button"
            variant="ghost"
            size="xs"
            aria-label={
              activeCount > 0 ? `Filtros, ${activeCount} em uso` : "Filtros"
            }
            className="h-6 gap-1 px-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <SlidersHorizontal className="size-3.5" />
            {activeCount > 0 && (
              <Badge
                variant="secondary"
                className="h-4 min-w-4 px-1 text-[10px] font-bold"
              >
                {activeCount}
              </Badge>
            )}
          </InputGroupButton>
        }
      />
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Filtros</DrawerTitle>
        </DrawerHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          <DrawerList>
            {filters.map((filter) => (
              <FilterRow
                key={filter.name}
                filter={filter}
                onClick={() => openSection(filter.name)}
              />
            ))}
          </DrawerList>
          {sections}
        </div>
        <DrawerFooter className="flex-row gap-2 border-t pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <Button
            type="button"
            variant="outline"
            disabled={!hasAny}
            onClick={clear}
            className="flex-1"
          >
            Limpar
          </Button>
          <DrawerClose
            render={<Button type="button" className="flex-1" />}
          >
            Fechar
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}

function FilterRow({
  filter,
  onClick,
}: {
  filter: ResolvedFilter
  onClick: () => void
}) {
  const Icon = filter.icon

  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={onClick}
      className={drawerListItemClassName}
    >
      <DrawerListIcon>
        <Icon />
      </DrawerListIcon>
      <span className="flex-1 truncate">{filter.label}</span>
      <span
        className={cn(
          "min-w-0 truncate text-xs",
          !filter.isActive && "font-normal text-muted-foreground"
        )}
      >
        {filter.isActive ? filter.text : filter.allLabel}
      </span>
      <ChevronRight
        aria-hidden
        className="size-4 shrink-0 text-muted-foreground/60"
      />
    </button>
  )
}

/** Busca com o botão da gaveta central e, embaixo, uma etiqueta por filtro. */
export function FilterBarMobile({
  search,
  onSearchChange,
  searchPlaceholder,
  filters,
  activeCount,
  hasAny,
  clear,
  count,
  className,
}: FilterBarProps) {
  const { openSection, sections } = useSectionDrawers(filters)

  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)}>
      <SearchInput
        value={search}
        onChange={onSearchChange}
        placeholder={searchPlaceholder}
      >
        <FiltersDrawer
          filters={filters}
          activeCount={activeCount}
          hasAny={hasAny}
          clear={clear}
        />
      </SearchInput>
      <FilterBadgesCarousel
        items={filters.map((filter) => ({
          key: filter.name,
          ...toFilterBadge(filter),
          onSelect: () => openSection(filter.name),
          selectAriaLabel: filterAriaLabel(filter),
        }))}
        onClearAll={clear}
        clearAllLabel="Limpar"
        count={count}
      />
      {sections}
    </div>
  )
}
