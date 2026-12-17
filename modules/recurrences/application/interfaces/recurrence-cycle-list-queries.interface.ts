import type { AggregateCyclesParams } from "@/domain/cycles/core/cycle.types";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";

/**
 * Leitura da lista de ciclos de uma recorrência, já projetada no contrato canônico (DIR-ARQ-013).
 * A aplicação decide quais ciclos (horizonte, regras e janelas); a infra busca e projeta.
 */
export interface IRecurrenceCycleListQueries {
    list(params: AggregateCyclesParams): Promise<CycleListItem[]>;
}
