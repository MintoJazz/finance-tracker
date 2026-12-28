import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";

/**
 * Seleção de ciclos, opcional na `CycleTable` e na `CycleList`. Quem guarda a escolha é a tela,
 * porque ela pode passar por várias listas e períodos.
 */
export interface CycleSelection {
    /** Seleção ligada. Desligada, a tabela não muda e, na lista, só o ícone escolhe o ciclo. */
    isActive: boolean;
    isSelected: (item: CycleListItem) => boolean;
    /** Ciclos que podem ser marcados. Padrão: todos. */
    isSelectable?: (item: CycleListItem) => boolean;
    /** Só os ciclos que mudaram. Com a seleção desligada, vem do ícone: a tela decide se a liga. */
    onChange: (items: CycleListItem[], selected: boolean) => void;
}
