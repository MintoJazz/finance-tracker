"use client"

import type { ReactNode } from "react"
import { Toggle } from "@/components/ui/toggle"
import type { FilterIcon } from "@/types/url-filters.types"

interface TogglePillProps {
  icon: FilterIcon
  pressed: boolean
  onPressedChange: (pressed: boolean) => void
  children: ReactNode
}

/** Etiqueta que liga e desliga, sem popover, ao lado das de filtro. */
export function TogglePill({ icon: Icon, pressed, onPressedChange, children }: TogglePillProps) {
  return (
    <Toggle
      variant="outline"
      size="sm"
      pressed={pressed}
      onPressedChange={onPressedChange}
      className="h-7 gap-1.5 rounded-full px-2.5 text-xs font-medium"
    >
      <Icon className="size-3.5 opacity-80" />
      {children}
    </Toggle>
  )
}
