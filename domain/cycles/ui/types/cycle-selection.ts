import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";

/**
 * Seleção de ciclos, opcional na `CycleTable` e na `CycleList`. Quem guarda a escolha é a tela,
 * porque ela pode passar por várias listas e períodos.
 */
export interface CycleSelection {
    /** Modo de seleção da lista: desligado, só o ícone escolhe o ciclo. Na tabela, as caixas aparecem sempre. */
    isActive: boolean;
    isSelected: (item: CycleListItem) => boolean;
    /** Ciclos que podem ser marcados. Padrão: todos. */
    isSelectable?: (item: CycleListItem) => boolean;
    /** Só os ciclos que mudaram. Pode vir com o modo desligado, do ícone da lista ou da caixa da tabela: a tela decide se o liga. */
    onChange: (items: CycleListItem[], selected: boolean) => void;
}
