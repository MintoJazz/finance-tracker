"use client"

import * as React from "react"
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from "lucide-react"
import { EntityAvatar } from "@/components/entity-avatar"
import { Button } from "@/components/ui/button"
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/ui/combobox"
import { cn } from "@/lib/utils"
import { canCreate, filterOptions, type PickerOption } from "./filter-options"

export type { PickerOption } from "./filter-options"

export interface OptionPickerProps {
  options: readonly PickerOption[]
  value: PickerOption["id"] | null
  onSelect: (id: PickerOption["id"]) => void
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  /** O campo: a lista abre ao lado dele. */
  anchor: React.RefObject<HTMLElement | null>
  searchPlaceholder: string
  emptyMessage: string
  /** A lista de onde esta veio. */
  parent?: { title: string; backLabel: string; onBack: () => void } | null
  /** A lista vem em partes, uma por vez, com setas para trocar. */
  pages?: { title: string; previousLabel: string; onPrevious: () => void; nextLabel: string; onNext: () => void }
  /** Oferece criar o que foi digitado e não existe. */
  create?: { detail: string; onCreate: (name: string) => void }
  /** O `ComboboxTrigger`. */
  children: React.ReactNode
}

const CREATE_ID = "create"
/** Da borda do campo até fora do painel do formulário, que tem 1rem de margem interna. */
export const SIDE_OFFSET = 28

/**
 * Lista com busca que abre ao lado do formulário, na altura do campo, sem cobrir os outros. Sem espaço ao lado, abre
 * embaixo.
 */
export function OptionPicker({ options, value, onSelect, isOpen, onOpenChange, anchor, searchPlaceholder, emptyMessage, parent, pages, create, children }: OptionPickerProps) {
  const popupRef = React.useRef<HTMLDivElement>(null)
  const [query, setQuery] = React.useState("")
  const name = query.trim()

  const items = React.useMemo(() => {
    const found = filterOptions(options, query)
    return create && canCreate(options, query) ? [...found, { id: CREATE_ID, label: `Criar "${name}"`, detail: create.detail, opensMore: true }] : found
  }, [options, query, name, create])

  const choose = (option: PickerOption) => {
    setQuery("")
    if (option.id === CREATE_ID) return create?.onCreate(name)
    onSelect(option.id)
    if (!option.opensMore) onOpenChange(false)
  }

  return (
    <Combobox<PickerOption>
      items={items}
      filter={null}
      autoHighlight
      value={options.find(({ id }) => id === value) ?? null}
      itemToStringLabel={({ label }) => label}
      isItemEqualToValue={(a, b) => a.id === b.id}
      inputValue={query}
      onInputValueChange={setQuery}
      open={isOpen}
      onOpenChange={(open, { reason }) => {
        // Quem decide se a escolha fecha é a opção: uma que leva a outra lista continua aberta.
        if (reason === "item-press") return
        if (open) setQuery("")
        onOpenChange(open)
      }}
    >
      {children}
      <ComboboxContent
        ref={popupRef}
        anchor={anchor}
        side="left"
        sideOffset={({ side }) => (side === "left" ? SIDE_OFFSET : 6)}
        collisionAvoidance={{ side: "flip", align: "shift", fallbackAxisSide: "end" }}
        className="w-72 data-[chips=true]:min-w-0"
      >
        {parent && (
          <div className="flex h-9 items-center gap-1.5 border-b px-1.5">
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={parent.backLabel}
              onClick={() => {
                setQuery("")
                parent.onBack()
                // O botão some com a lista; o teclado segue na busca.
                popupRef.current?.querySelector("input")?.focus()
              }}
            >
              <ChevronLeftIcon className="size-4" />
            </Button>
            <span className="min-w-0 truncate text-sm font-medium">{parent.title}</span>
          </div>
        )}
        {pages && (
          <div className="flex h-9 items-center justify-between gap-1.5 border-b px-1.5">
            <PageButton label={pages.previousLabel} onPress={pages.onPrevious}>
              <ChevronLeftIcon className="size-4" />
            </PageButton>
            <span aria-live="polite" className="text-sm font-medium tabular-nums">{pages.title}</span>
            <PageButton label={pages.nextLabel} onPress={pages.onNext}>
              <ChevronRightIcon className="size-4" />
            </PageButton>
          </div>
        )}
        <ComboboxInput placeholder={searchPlaceholder} showTrigger={false} />
        <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
        {/* Altura fixa quando a lista é longa, para o painel não pular enquanto se busca; o título da outra lista desconta. */}
        <ComboboxList className={cn(parent || pages ? "not-data-empty:h-51" : options.length > 4 && "not-data-empty:h-60")}>
          {(option: PickerOption) => (
            <ComboboxItem key={option.id} value={option} onClick={() => choose(option)} className="py-1.5">
              {option.id === CREATE_ID ? (
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-dashed border-primary/40 bg-primary/5">
                  <PlusIcon />
                </span>
              ) : (
                option.icon !== undefined && <EntityAvatar name={option.label} icon={option.icon} color={option.color ?? null} />
              )}
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{option.label}</span>
                {option.detail && <span className="truncate text-xs text-muted-foreground">{option.detail}</span>}
              </span>
              {option.extra && <span className="shrink-0 text-xs font-semibold tabular-nums">{option.extra}</span>}
              {option.opensMore && option.id !== value && <ChevronRightIcon className="absolute right-2 text-muted-foreground" />}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

/** Trocar de parte não tira o foco da busca. */
function PageButton({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Button type="button" variant="ghost" size="icon-xs" aria-label={label} onMouseDown={(event) => event.preventDefault()} onClick={onPress}>
      {children}
    </Button>
  )
}
