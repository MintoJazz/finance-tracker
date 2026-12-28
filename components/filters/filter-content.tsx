"use client"

import { Check } from "lucide-react"
import { DrawerList, drawerListItemClassName } from "@/components/drawer-list"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { ResolvedFilter } from "@/types/url-filters.types"

const ALL = "__all__"

interface FilterContentProps {
  filter: ResolvedFilter
  close: () => void
  /** `menu`: opções no popover. `list`: a lista em caixa das gavetas. */
  variant: "menu" | "list"
}

/** Conteúdo de um filtro, no popover ou na gaveta: a lista de opções ou o conteúdo próprio. */
export function FilterContent({ filter, close, variant }: FilterContentProps) {
  if (filter.children) {
    return filter.children({
      value: filter.value,
      onChange: filter.onChange,
      close,
    })
  }

  const current = filter.isActive ? String(filter.value) : ALL
  const items = [
    { value: ALL, label: filter.allLabel },
    ...(filter.options ?? []),
  ]
  const pick = (value: string | undefined) => {
    // Escolher a opção atual não muda nada, só fecha.
    if (value && value !== current) {
      filter.onChange(value === ALL ? undefined : value)
    }
    close()
  }

  if (variant === "list") {
    return (
      <DrawerList role="group" aria-label={filter.label}>
        {items.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={value === current}
            onClick={() => pick(value)}
            className={drawerListItemClassName}
          >
            <span className="flex-1 truncate">{label}</span>
            {value === current && <Check aria-hidden className="size-4" />}
          </button>
        ))}
      </DrawerList>
    )
  }

  return (
    <ToggleGroup
      orientation="vertical"
      spacing={0.5}
      value={[current]}
      onValueChange={(next: string[]) => pick(next.at(-1))}
      aria-label={filter.label}
      className="w-full"
    >
      {items.map(({ value, label }) => (
        <ToggleGroupItem
          key={value}
          value={value}
          className="w-full justify-between gap-3 px-2 font-normal aria-pressed:bg-transparent aria-pressed:font-medium aria-pressed:hover:bg-muted"
        >
          <span className="truncate">{label}</span>
          {value === current && <Check aria-hidden />}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
