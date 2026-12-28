"use client"

import type { Row, Table } from "@tanstack/react-table"

import { Checkbox } from "@/components/ui/checkbox"

export function SelectAllCheckbox<TData>({ table }: { table: Table<TData> }) {
  if (!table.getPaginationRowModel().rows.some((row) => row.getCanSelect())) return null

  const allSelected = table.getIsAllPageRowsSelected()
  const someSelected = table.getIsSomePageRowsSelected()

  return (
    <Checkbox
      checked={allSelected}
      indeterminate={!allSelected && someSelected}
      onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
      aria-label="Selecionar todas"
    />
  )
}

export function SelectRowCheckbox<TData>({
  row,
  label = "Selecionar linha",
}: {
  row: Row<TData>
  label?: string
}) {
  if (!row.getCanSelect()) return null

  return (
    <span role="presentation" onClick={(e) => e.stopPropagation()}>
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label={label}
      />
    </span>
  )
}