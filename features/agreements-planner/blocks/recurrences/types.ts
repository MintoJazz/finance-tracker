import type { PlannerRecurrence } from "@/features/agreements-planner/types";

export interface RecurrencesSlice {
    /** `null`: a carga falhou na page. */
    items: PlannerRecurrence[] | null;
    onSetEnabled: (recurrence: { id: number; name: string }, isEnabled: boolean) => void;
    onRetry: () => void;
}

export const RECURRENCES_ERROR = "Não foi possível carregar as recorrências.";
