import type { PlannerCycle } from "@/features/agreements-planner/types";

export interface CyclesSlice {
    items: PlannerCycle[];
    /** Ciclos do período sem busca nem filtros. */
    unfilteredTotal: number;
    isLoading: boolean;
    hasFilters: boolean;
    onClearFilters: () => void;
}
