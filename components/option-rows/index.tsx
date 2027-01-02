"use client"

import * as React from "react"
import { CheckIcon, ChevronRightIcon, PencilIcon, XIcon, type LucideIcon } from "lucide-react"
import { OptionPicker, SIDE_OFFSET, type OptionPickerProps } from "@/components/option-picker"
import { Button } from "@/components/ui/button"
import { ComboboxTrigger } from "@/components/ui/combobox"
import { FieldTitle } from "@/components/ui/field"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Switch } from "@/components/ui/switch"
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
}

const ROW_CLASS = "flex h-8 w-full items-center gap-2 px-2.5 text-left text-sm"
const TRIGGER_CLASS = cn(
  ROW_CLASS,
  "outline-none transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset data-popup-open:bg-muted"
)
/** A seta aponta para onde a lista abre; com um valor, o "x" ocupa o lugar dela. */
const arrowClass = (isSet: boolean) => cn("[&>svg:last-child]:shrink-0 [&>svg:last-child]:-rotate-90", isSet && "[&>svg:last-child]:invisible")

const clearLabel = (label: string) => `${label}: voltar ao padrão`

function RowText({ icon: Icon, label, value, fallback }: Omit<RowProps, "onClear">) {
  return (
    <>
      <Icon className="size-4 shrink-0 text-muted-foreground" />
      <span className="shrink-0">{label}</span>
      <span className={cn("min-w-0 flex-1 truncate text-right", value === null && "text-muted-foreground")}>{value ?? fallback}</span>
    </>
  )
}

/** O campo digitado dentro da linha: sem borda própria, porque a linha é que mostra o foco. */
export const ROW_INPUT_CLASS = "h-full min-w-0 flex-1 bg-transparent text-right font-mono text-sm tabular-nums outline-none placeholder:text-muted-foreground"

interface TypedOptionRowProps extends RowProps {
  /** O campo, com `ROW_INPUT_CLASS`. */
  children: (inputId: string) => React.ReactNode
}

/** Uma opção que se digita: a própria linha vira o campo. Enter, Esc ou sair dela terminam. */
export function TypedOptionRow({ children, onClear, ...text }: TypedOptionRowProps) {
  const inputId = React.useId()
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const [isTyping, setIsTyping] = React.useState(false)
  const returnsFocus = React.useRef(false)

  React.useEffect(() => {
    if (isTyping) document.getElementById(inputId)?.focus()
    else if (returnsFocus.current) triggerRef.current?.focus()
    returnsFocus.current = false
  }, [isTyping, inputId])

  const finish = () => {
    returnsFocus.current = true
    setIsTyping(false)
  }

  if (isTyping) {
    return (
      <div
        className={cn(ROW_CLASS, "ring-3 ring-ring/50 ring-inset")}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setIsTyping(false)
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter" && event.key !== "Escape") return
          // Nem envia o formulário, nem fecha o painel dele.
          event.preventDefault()
          event.stopPropagation()
          finish()
        }}
      >
        <text.icon className="size-4 shrink-0 text-muted-foreground" />
        <label htmlFor={inputId} className="shrink-0">
          {text.label}
        </label>
        {children(inputId)}
        <Button type="button" variant="ghost" size="icon-xs" aria-label="Concluir" title="Concluir" onClick={finish} className="-mr-1 text-muted-foreground">
          <CheckIcon className="size-4" />
        </Button>
      </div>
    )
  }

  return (
    <div className="relative">
      <button ref={triggerRef} type="button" onClick={() => setIsTyping(true)} className={TRIGGER_CLASS}>
        <RowText {...text} />
        <PencilIcon className={cn("size-4 shrink-0 text-muted-foreground", text.value !== null && "invisible")} />
      </button>
      {text.value !== null && <ClearButton label={clearLabel(text.label)} onClear={onClear} fieldRef={triggerRef} />}
    </div>
  )
}

interface ToggleOptionRowProps extends Pick<RowProps, "icon" | "label"> {
  /** O que acontece do jeito que está. */
  text: string
  isOn: boolean
  onChange: (isOn: boolean) => void
}

/** Uma opção de ligar e desligar: a linha inteira é a chave. */
export function ToggleOptionRow({ icon, label, text, isOn, onChange }: ToggleOptionRowProps) {
  return (
    <label className={cn(ROW_CLASS, "cursor-pointer transition-colors hover:bg-muted/50")}>
      <RowText icon={icon} label={label} value={isOn ? text : null} fallback={text} />
      <Switch size="sm" aria-label={label} checked={isOn} onCheckedChange={onChange} />
    </label>
  )
}

type PickerProps = Omit<OptionPickerProps, "anchor" | "children" | "value"> & {
  selectedId: OptionPickerProps["value"]
  triggerRef?: React.RefObject<HTMLButtonElement | null>
}

/** Uma opção que se escolhe numa lista, que abre ao lado. */
export function OptionPickerRow({ icon, label, value, fallback, onClear, selectedId, triggerRef, ...picker }: RowProps & PickerProps) {
  const ownRef = React.useRef<HTMLButtonElement>(null)
  const ref = triggerRef ?? ownRef
  return (
    <div className="relative">
      <OptionPicker {...picker} value={selectedId} anchor={ref}>
        <ComboboxTrigger ref={ref} type="button" aria-label={label} className={cn(TRIGGER_CLASS, arrowClass(value !== null))}>
          <RowText icon={icon} label={label} value={value} fallback={fallback} />
        </ComboboxTrigger>
      </OptionPicker>
      {value !== null && <ClearButton label={clearLabel(label)} onClear={onClear} fieldRef={ref} />}
    </div>
  )
}

interface OptionPickerFieldProps extends Omit<PickerProps, "aria-invalid"> {
  id?: string
  "aria-invalid"?: boolean
  /** Ícone ou imagem do escolhido. */
  leading?: React.ReactNode
  value: string | null
  placeholder: React.ReactNode
  clearLabel: string
  onClear: () => void
}

/** A mesma lista num campo comum, com o rótulo em cima. */
export function OptionPickerField({ id, "aria-invalid": isInvalid, leading, value, placeholder, clearLabel, onClear, selectedId, triggerRef, ...picker }: OptionPickerFieldProps) {
  const ownRef = React.useRef<HTMLButtonElement>(null)
  const ref = triggerRef ?? ownRef
  return (
    <div className="relative">
      <OptionPicker {...picker} value={selectedId} anchor={ref}>
        <ComboboxTrigger
          id={id}
          aria-invalid={isInvalid}
          ref={ref}
          render={<Button type="button" variant="outline" />}
          className={cn("w-full justify-start gap-2 font-normal", arrowClass(value !== null), value === null && "text-muted-foreground")}
        >
          {leading}
          <span className="min-w-0 flex-1 truncate text-left">{value ?? placeholder}</span>
        </ComboboxTrigger>
      </OptionPicker>
      {value !== null && <ClearButton label={clearLabel} onClear={onClear} fieldRef={ref} />}
    </div>
  )
}

interface PanelFieldProps {
  id?: string
  "aria-invalid"?: boolean
  /** O que o painel reúne, para leitores de tela. */
  label: string
  leading?: React.ReactNode
  /** O resumo do que foi preenchido. */
  value: string | null
  placeholder: string
  /** Os campos. */
  children: React.ReactNode
}

/** Vários campos que são um assunto só, num campo comum: eles abrem ao lado, como as listas. Enter, Esc ou clicar fora terminam. */
export function PanelField({ id, "aria-invalid": isInvalid, label, leading, value, placeholder, children }: PanelFieldProps) {
  const popupRef = React.useRef<HTMLDivElement>(null)
  const [isOpen, setIsOpen] = React.useState(false)
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        id={id}
        aria-invalid={isInvalid}
        render={<Button type="button" variant="outline" />}
        className={cn("w-full justify-start gap-2 font-normal", value === null && "text-muted-foreground")}
      >
        {leading}
        <span className="min-w-0 flex-1 truncate text-left">{value ?? placeholder}</span>
        <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent
        ref={popupRef}
        aria-label={label}
        side="left"
        align="start"
        sideOffset={({ side }) => (side === "left" ? SIDE_OFFSET : 6)}
        initialFocus={() => popupRef.current?.querySelector("input") ?? true}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || !(event.target instanceof HTMLInputElement)) return
          event.preventDefault()
          setIsOpen(false)
        }}
      >
        {children}
      </PopoverContent>
    </Popover>
  )
}

interface ClearButtonProps {
  label: string
  onClear: () => void
  /** Recebe o foco, porque o botão some. */
  fieldRef: React.RefObject<HTMLElement | null>
}

/** O "x" na ponta de um campo de escolha já preenchido. */
function ClearButton({ label, onClear, fieldRef }: ClearButtonProps) {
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
