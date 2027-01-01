"use client"

import * as React from "react"
import { ChevronRight, X, type LucideIcon } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

interface OptionRowsProps {
  label?: string
  children: React.ReactNode
}

/** O que dá para deixar como está num formulário do computador: uma linha de altura fixa por opção (`DIR-UX-016`). */
export function OptionRows({ label = "Opcional", children }: OptionRowsProps) {
  const labelId = React.useId()
  return (
    <div role="group" aria-labelledby={labelId} className="flex min-w-0 flex-col gap-1.5">
      <span id={labelId} className="text-xs font-medium text-muted-foreground">
        {label}
      </span>
      <div className="divide-y overflow-hidden rounded-xl border">{children}</div>
    </div>
  )
}

interface OptionRowProps {
  icon: LucideIcon
  label: string
  /** O escolhido, em texto; `null` enquanto vale o padrão. */
  value: string | null
  /** O que acontece se ninguém mexer. */
  fallback: string
  onClear: () => void
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  triggerRef?: React.RefObject<HTMLButtonElement | null>
  /** O campo, que abre por cima do formulário, sem empurrar nada. */
  children: React.ReactNode
}

export function OptionRow({ icon: Icon, label, value, fallback, onClear, isOpen, onOpenChange, triggerRef, children }: OptionRowProps) {
  const ownRef = React.useRef<HTMLButtonElement>(null)
  const ref = triggerRef ?? ownRef
  return (
    <div className="relative">
      <Popover open={isOpen} onOpenChange={onOpenChange}>
        <PopoverTrigger
          ref={ref}
          type="button"
          className="flex h-11 w-full items-center gap-2 pr-8.5 pl-3 text-left text-sm outline-none transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset data-popup-open:bg-muted/50"
        >
          <Icon className="size-4 shrink-0 text-muted-foreground" />
          <span className="shrink-0">{label}</span>
          <span className={cn("min-w-0 flex-1 truncate text-right", value === null ? "text-muted-foreground" : "font-medium")}>
            {value ?? fallback}
          </span>
        </PopoverTrigger>
        <OptionPopover label={label}>{children}</OptionPopover>
      </Popover>
      {value === null ? (
        <ChevronRight aria-hidden className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
      ) : (
        <ClearButton
          label={`${label}: voltar ao padrão`}
          onClick={() => {
            onClear()
            ref.current?.focus()
          }}
        />
      )}
    </div>
  )
}

/** O painel de um campo, da largura dele, já com o foco no que se digita. */
export function OptionPopover({ label, children }: { label: string; children: React.ReactNode }) {
  const popupRef = React.useRef<HTMLDivElement>(null)
  return (
    <PopoverContent ref={popupRef} initialFocus={() => popupRef.current?.querySelector("input") ?? true} aria-label={label} align="start" className="w-(--anchor-width) gap-3 p-3">
      {children}
    </PopoverContent>
  )
}

/** O "x" na ponta de um campo já preenchido. */
export function ClearButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="absolute top-1/2 right-1 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
    >
      <X className="size-3.5" />
    </button>
  )
}

/** Uma linha de ajuda dentro do painel do campo. */
export function OptionHint({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-muted-foreground">{children}</p>
}
