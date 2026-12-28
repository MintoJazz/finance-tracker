import type { CycleSelection } from "@/domain/cycles/ui/types/cycle-selection";
import type { PlannerSimulation } from "@/features/agreements-planner/types";

export interface SimulationSlice {
    isActive: boolean;
    /** Há ciclos escolhidos, mesmo que o efeito deles ainda não tenha chegado. */
    hasChosen: boolean;
    /** Último efeito calculado; `null` antes do primeiro e quando a consulta falha. */
    data: PlannerSimulation | null;
    error: string | null;
    isLoading: boolean;
    selection: CycleSelection;
    onStart: () => void;
    onExit: () => void;
    onClear: () => void;
    onRetry: () => void;
}
