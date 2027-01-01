"use client"

import * as React from "react"
import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

const TONES = {
  negative: { active: "border-red-500/60 bg-red-500/10 ring-1 ring-red-500/30", icon: "text-red-500" },
  positive: { active: "border-emerald-500/60 bg-emerald-500/10 ring-1 ring-emerald-500/30", icon: "text-emerald-500" },
}

export interface ChoiceOption<T extends string> {
  value: T
  label: string
  icon: LucideIcon
  tone: keyof typeof TONES
}

interface Props<T extends string> extends Omit<React.ComponentProps<"div">, "onChange"> {
  options: readonly ChoiceOption<T>[]
  value?: T
  onChange: (value: T) => void
}

/** Escolha entre dois caminhos: um botão ao lado do outro, cada um com a própria cor. */
export function ChoiceButtons<T extends string>({ options, value, onChange, className, ...props }: Props<T>) {
  return (
    <div role="radiogroup" className={cn("grid grid-cols-2 gap-2", className)} {...props}>
      {options.map(({ value: option, label, icon: Icon, tone }) => {
        const isActive = value === option
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={isActive}
            onClick={() => onChange(option)}
            className={cn(
              "flex h-9 items-center justify-center gap-2 rounded-lg border border-input px-2 text-xs font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              isActive ? TONES[tone].active : "text-muted-foreground hover:bg-muted/50"
            )}
          >
            <Icon className={cn("size-3.5 shrink-0", TONES[tone].icon)} />
            <span className={cn("truncate", isActive && TONES[tone].icon)}>{label}</span>
          </button>
        )
      })}
    </div>
  )
}
