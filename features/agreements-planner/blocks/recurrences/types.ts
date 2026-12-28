import type { PlannerRecurrence } from "@/features/agreements-planner/types";

export interface RecurrencesSlice {
    /** `null`: a carga falhou na page. */
    items: PlannerRecurrence[] | null;
    onSetEnabled: (recurrence: { id: number; name: string }, isEnabled: boolean) => void;
    onRetry: () => void;
}

export const RECURRENCES_ERROR = "Não foi possível carregar as recorrências.";
export const RECURRENCES_EMPTY = "Nenhuma recorrência cadastrada.";

/** "5 de 6 ativas". */
export function formatEnabledCount(items: PlannerRecurrence[]): string {
    return `${items.filter(({ isEnabled }) => isEnabled).length} de ${items.length} ativas`;
}
