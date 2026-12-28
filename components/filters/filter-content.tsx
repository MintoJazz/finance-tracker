"use client"

import { Check } from "lucide-react"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import type { ResolvedFilter } from "@/types/url-filters.types"

const ALL = "__all__"

interface FilterContentProps {
  filter: ResolvedFilter
  close: () => void
  itemClassName?: string
}

/** Conteúdo de um filtro, o mesmo no popover e na gaveta: a lista de opções ou o conteúdo próprio. */
export function FilterContent({
  filter,
  close,
  itemClassName,
}: FilterContentProps) {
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

  return (
    <ToggleGroup
      orientation="vertical"
      spacing={0.5}
      value={[current]}
      onValueChange={(next: string[]) => {
        // Tocar na opção atual devolve a lista vazia: nada muda, só fecha.
        const picked = next.at(-1)
        if (picked) filter.onChange(picked === ALL ? undefined : picked)
        close()
      }}
      aria-label={filter.label}
      className="w-full"
    >
      {items.map(({ value, label }) => (
        <ToggleGroupItem
          key={value}
          value={value}
          className={cn(
            "w-full justify-between gap-3 px-2 font-normal aria-pressed:bg-transparent aria-pressed:font-medium aria-pressed:hover:bg-muted",
            itemClassName
          )}
        >
          <span className="truncate">{label}</span>
          {value === current && <Check aria-hidden />}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
