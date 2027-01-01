"use client"

import * as React from "react"
import { ChevronDownIcon, XIcon, type LucideIcon } from "lucide-react"
import { OptionCombobox } from "@/components/option-combobox"
import { Button } from "@/components/ui/button"
import { ComboboxTrigger } from "@/components/ui/combobox"
import { FieldTitle } from "@/components/ui/field"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

interface OptionRowsProps {
  label?: string
  children: React.ReactNode
}

/** O que dá para deixar como está num formulário do computador: uma linha por opção, com a cara de um campo (`DIR-UX-016`). */
export function OptionRows({ label = "Opcional", children }: OptionRowsProps) {
  const labelId = React.useId()
  return (
    <div role="group" aria-labelledby={labelId} className="flex min-w-0 flex-col gap-1">
      <FieldTitle id={labelId}>{label}</FieldTitle>
      <div className="divide-y divide-input overflow-hidden rounded-lg border border-input dark:bg-input/30">{children}</div>
    </div>
  )
}

interface RowProps {
  icon: LucideIcon
  label: string
  /** O escolhido, em texto; `null` enquanto vale o padrão. */
  value: string | null
  /** O que acontece se ninguém mexer. */
  fallback: string
  onClear: () => void
  isOpen: boolean
  onOpenChange: (open: boolean) => void
}

const TRIGGER_CLASS =
  "flex h-8 w-full items-center gap-2 px-2.5 text-left text-sm outline-none transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset data-popup-open:bg-muted/50"

/** Com um valor, o "x" ocupa o lugar da seta, como nos outros campos de escolha. */
const arrowClass = (isSet: boolean) => cn("size-4 shrink-0 text-muted-foreground", isSet && "invisible")

function RowText({ icon: Icon, label, value, fallback }: Pick<RowProps, "icon" | "label" | "value" | "fallback">) {
  return (
    <>
      <Icon className="size-4 shrink-0 text-muted-foreground" />
      <span className="shrink-0">{label}</span>
      <span className={cn("min-w-0 flex-1 truncate text-right", value === null && "text-muted-foreground")}>{value ?? fallback}</span>
    </>
  )
}

/** Uma opção que se digita ou marca: o campo abre num painel sobre o formulário, sem empurrar nada. */
export function OptionRow({ isOpen, onOpenChange, onClear, children, ...text }: RowProps & { children: React.ReactNode }) {
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  return (
    <div className="relative">
      <Popover open={isOpen} onOpenChange={onOpenChange}>
        <PopoverTrigger ref={triggerRef} type="button" className={TRIGGER_CLASS}>
          <RowText {...text} />
          <ChevronDownIcon className={arrowClass(text.value !== null)} />
        </PopoverTrigger>
        <PopoverContent aria-label={text.label} align="start" className="w-(--anchor-width)">
          {children}
        </PopoverContent>
      </Popover>
      {text.value !== null && <ClearButton label={`${text.label}: voltar ao padrão`} onClear={onClear} fieldRef={triggerRef} />}
    </div>
  )
}

interface OptionComboboxRowProps
  extends Omit<RowProps, "value">,
    Omit<React.ComponentProps<typeof OptionCombobox>, "anchor" | "children" | "value"> {
  value: string | null
  selectedId: React.ComponentProps<typeof OptionCombobox>["value"]
  triggerRef?: React.RefObject<HTMLButtonElement | null>
}

/** Uma opção que se escolhe numa lista. */
export function OptionComboboxRow({ icon, label, value, fallback, onClear, selectedId, triggerRef, ...combobox }: OptionComboboxRowProps) {
  const ownRef = React.useRef<HTMLButtonElement>(null)
  const ref = triggerRef ?? ownRef
  return (
    <div className="relative">
      <OptionCombobox {...combobox} value={selectedId} anchor={ref}>
        <ComboboxTrigger ref={ref} type="button" aria-label={label} className={cn(TRIGGER_CLASS, "[&>svg:last-child]:shrink-0", value !== null && "[&>svg:last-child]:invisible")}>
          <RowText icon={icon} label={label} value={value} fallback={fallback} />
        </ComboboxTrigger>
      </OptionCombobox>
      {value !== null && <ClearButton label={`${label}: voltar ao padrão`} onClear={onClear} fieldRef={ref} />}
    </div>
  )
}

interface ClearButtonProps {
  label: string
  onClear: () => void
  /** Recebe o foco, porque o botão some. */
  fieldRef: React.RefObject<HTMLElement | null>
}

/** O "x" na ponta de um campo de escolha já preenchido. */
export function ClearButton({ label, onClear, fieldRef }: ClearButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      aria-label={label}
      title={label}
      onClick={() => {
        onClear()
        fieldRef.current?.focus()
      }}
      className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground"
    >
      <XIcon className="size-4" />
    </Button>
  )
}
