import type { CycleSelection } from "@/domain/cycles/ui/types/cycle-selection";
import type { PlannerSimulation } from "@/features/agreements-planner/types";

export interface SimulationSlice {
    /** Há ciclos escolhidos, mesmo que o efeito deles ainda não tenha chegado. */
    isActive: boolean;
    /** Quantos foram escolhidos, sem esperar o cálculo. */
    chosenCount: number;
    /** Último efeito calculado; `null` antes do primeiro e quando a consulta falha. */
    data: PlannerSimulation | null;
    error: string | null;
    isLoading: boolean;
    selection: CycleSelection;
    /** Desmarca todos e encerra a simulação. */
    onClear: () => void;
    onRetry: () => void;
}

/** "1 ciclo selecionado". */
export const formatSelectedCount = (count: number) => `${count} ${count === 1 ? "ciclo selecionado" : "ciclos selecionados"}`;

/** O ciclo que deixou de existir continua entre os escolhidos, mas sai do cálculo. */
export const countSelected = ({ data, isLoading, chosenCount }: SimulationSlice) =>
    data && !isLoading ? data.steps.length : chosenCount;
