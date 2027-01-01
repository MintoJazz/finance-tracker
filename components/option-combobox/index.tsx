"use client"

import * as React from "react"
import { Plus } from "lucide-react"
import { EntityAvatar } from "@/components/entity-avatar"
import {
  Combobox,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
} from "@/components/ui/combobox"
import { filterGroups, type ComboboxOption, type ComboboxOptionGroup } from "./filter-groups"

export type { ComboboxOption, ComboboxOptionGroup } from "./filter-groups"

interface CreateOption {
  /** O que se cria com o texto digitado, como em `categoria`. */
  noun: string
  onCreate: (name: string) => void
}

interface Props {
  groups: readonly ComboboxOptionGroup[]
  value: ComboboxOption["id"] | null
  onSelect: (id: ComboboxOption["id"]) => void
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  /** Onde a lista encosta e de onde tira a largura. */
  anchor: React.RefObject<HTMLElement | null>
  searchPlaceholder: string
  emptyMessage: string
  create?: readonly CreateOption[]
  /** O `ComboboxTrigger`. */
  children: React.ReactNode
}

const CREATE = "create:"

/** Combobox de um campo que mostra o escolhido, e não a busca: ela fica no topo da lista. */
export function OptionCombobox({ groups, value, onSelect, isOpen, onOpenChange, anchor, searchPlaceholder, emptyMessage, create = [], children }: Props) {
  const [query, setQuery] = React.useState("")
  const name = query.trim()

  const items = React.useMemo(() => {
    const found = filterGroups(groups, query)
    if (!name || create.length === 0) return found
    return [...found, { label: "Criar", items: create.map(({ noun }) => ({ id: `${CREATE}${noun}`, label: `Criar ${noun} "${name}"` })) }]
  }, [groups, query, name, create])

  const selected = groups.flatMap((group) => group.items).find(({ id }) => id === value) ?? null

  return (
    <Combobox<ComboboxOption>
      items={items}
      filter={null}
      autoHighlight
      value={selected}
      itemToStringLabel={({ label }) => label}
      isItemEqualToValue={(a, b) => a.id === b.id}
      inputValue={query}
      onInputValueChange={setQuery}
      open={isOpen}
      onOpenChange={(open) => {
        if (open) setQuery("")
        onOpenChange(open)
      }}
      onValueChange={(option) => {
        if (!option) return
        const creating = create.find(({ noun }) => option.id === `${CREATE}${noun}`)
        if (creating) creating.onCreate(name)
        else onSelect(option.id)
      }}
    >
      {children}
      <ComboboxContent anchor={anchor}>
        <ComboboxInput placeholder={searchPlaceholder} showTrigger={false} />
        <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
        <ComboboxList>
          {(group: ComboboxOptionGroup) => (
            <ComboboxGroup key={group.label} items={group.items}>
              <ComboboxLabel>{group.label}</ComboboxLabel>
              <ComboboxCollection>
                {(option: ComboboxOption) => (
                  <ComboboxItem key={option.id} value={option}>
                    {String(option.id).startsWith(CREATE) ? <Plus /> : <EntityAvatar name={option.label} icon={option.icon ?? null} color={option.color ?? null} size="sm" className="size-6 min-w-6 rounded-md" />}
                    <span className="truncate">{option.label}</span>
                  </ComboboxItem>
                )}
              </ComboboxCollection>
            </ComboboxGroup>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
