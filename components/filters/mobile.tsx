"use client"

import { useState, type ReactElement } from "react"
import { ChevronRight, SlidersHorizontal } from "lucide-react"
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
import { FilterPill } from "./filter-pill"
import type { FilterBarProps } from "./types"

/** Gaveta de um filtro. Dentro do conteúdo de outra gaveta, empilha sobre ela. */
function FilterSectionDrawer({
  filter,
  trigger,
}: {
  filter: ResolvedFilter
  trigger: ReactElement
}) {
  const [open, setOpen] = useState(false)

  return (
    <Drawer open={open} onOpenChange={setOpen} showSwipeHandle>
      <DrawerTrigger render={trigger} />
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{filter.label}</DrawerTitle>
        </DrawerHeader>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <FilterContent
            filter={filter}
            close={() => setOpen(false)}
            itemClassName="h-11"
          />
        </div>
      </DrawerContent>
    </Drawer>
  )
}

/** Gaveta central: uma linha por filtro, e cada linha empilha a gaveta da sua seção. */
function FiltersDrawer({
  filters,
  activeCount,
  hasAny,
  clear,
}: Pick<FiltersControl, "filters" | "activeCount" | "hasAny" | "clear">) {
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
            className="text-muted-foreground"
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
          {filters.map((filter) => (
            <FilterSectionDrawer
              key={filter.name}
              filter={filter}
              trigger={<FilterRow filter={filter} />}
            />
          ))}
        </div>
        <DrawerFooter className="flex-row pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={!hasAny}
            onClick={clear}
            className="flex-1"
          >
            Limpar
          </Button>
          <DrawerClose
            render={<Button type="button" size="lg" className="flex-1" />}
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
  ...props
}: { filter: ResolvedFilter } & React.ComponentProps<typeof Button>) {
  const Icon = filter.icon

  return (
    <Button
      type="button"
      variant="ghost"
      className="h-12 w-full justify-start gap-3 px-2 font-normal"
      {...props}
    >
      <Icon className="size-4 text-muted-foreground" />
      <span>{filter.label}</span>
      <span
        className={cn(
          "ml-auto min-w-0 truncate",
          filter.isActive ? "font-medium" : "text-muted-foreground"
        )}
      >
        {filter.isActive ? filter.text : filter.allLabel}
      </span>
      <ChevronRight aria-hidden className="size-4 text-muted-foreground" />
    </Button>
  )
}

/** Busca com o botão da gaveta central e, embaixo, uma pílula por filtro. */
export function FilterBarMobile({
  search,
  onSearchChange,
  searchPlaceholder,
  filters,
  activeCount,
  hasAny,
  clear,
  className,
}: FilterBarProps) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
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
      <div className="flex [scrollbar-width:none] gap-1.5 overflow-x-auto [&::-webkit-scrollbar]:hidden">
        {filters.map((filter) => (
          <FilterSectionDrawer
            key={filter.name}
            filter={filter}
            trigger={<FilterPill filter={filter} className="h-9" />}
          />
        ))}
        {hasAny && (
          <Button
            type="button"
            variant="ghost"
            onClick={clear}
            className="h-9 px-2 text-xs text-muted-foreground"
          >
            Limpar
          </Button>
        )}
      </div>
    </div>
  )
}
