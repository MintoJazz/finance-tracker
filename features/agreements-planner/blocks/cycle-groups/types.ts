import type { PlannerCycle } from "@/features/agreements-planner/types";

export interface CyclesSlice {
    items: PlannerCycle[];
    isLoading: boolean;
    hasFilters: boolean;
    onClearFilters: () => void;
}
