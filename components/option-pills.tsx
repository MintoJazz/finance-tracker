"use client"

import type { ReactNode, Ref } from "react"
import { Check, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

export interface PillOption {
  key: string
  label: string
  description?: string
  icon: LucideIcon
  active: boolean
}

interface OptionPillsProps {
  options: readonly PillOption[]
  onSelect: (key: string) => void
  /** Texto curto antes das pílulas (ex.: "Opções:"). */
  label?: string
  labelIcon?: LucideIcon
  ariaLabel: string
  className?: string
  ref?: Ref<HTMLDivElement>
}

/** Opções rápidas em uma linha que rola para o lado no celular e quebra no computador, onde não há como arrastar, acima dos botões do rodapé de uma gaveta ou diálogo. */
export function OptionPills({ options, onSelect, label, labelIcon: LabelIcon, ariaLabel, className, ref }: OptionPillsProps): ReactNode {
  if (options.length === 0) return null

  return (
    <div
      ref={ref}
      role="group"
      data-vaul-no-drag=""
      data-swipe-ignore=""
      data-base-ui-swipe-ignore=""
      style={{ touchAction: "pan-x" }}
      aria-label={ariaLabel}
      className={cn("flex select-none items-center gap-1.5 overflow-x-auto px-0.5 py-1 no-scrollbar md:flex-wrap md:overflow-visible", className)}
    >
      {label && (
        <span className="inline-flex shrink-0 items-center gap-1 pr-1 text-[11px] font-medium text-muted-foreground">
          {LabelIcon && <LabelIcon className="size-3 text-primary/80" />}
          {label}
        </span>
      )}
      {options.map(({ key, label: text, description, icon: Icon, active }) => (
        <button
          key={key}
          type="button"
          // O toque na pílula não tira o foco do campo aberto
          onMouseDown={(e) => e.preventDefault()}
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => onSelect(key)}
          aria-pressed={active}
          title={description}
          className={cn(
            "inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            active
              ? "border-primary bg-primary/12 font-semibold text-primary shadow-2xs"
              : "border-dashed border-border bg-muted/30 text-muted-foreground hover:border-border hover:bg-muted/60 hover:text-foreground"
          )}
        >
          {active ? <Check className="size-3.5 shrink-0" /> : <Icon className="size-3.5 shrink-0" />}
          <span>{text}</span>
        </button>
      ))}
    </div>
  )
}
