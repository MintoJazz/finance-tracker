import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";

/**
 * Fatura pré-escolhida para uma data: a que contém a data; senão a primeira aberta; senão a
 * primeira da lista. `null` só quando a lista está vazia.
 */
export function pickDefaultInvoice(items: readonly CycleListItem[], date: string | null | undefined): CycleListItem | null {
    const containing = date ? items.find((item) => item.from <= date && date <= item.to) : undefined;
    return containing ?? items.find((item) => item.status === "OPEN") ?? items[0] ?? null;
}
