import type { ReactNode } from "react";
import type { CyclesSlice } from "@/features/agreements-planner/blocks/cycle-groups/types";
import type { RecurrencesSlice } from "@/features/agreements-planner/blocks/recurrences/types";
import type { SimulationSlice } from "@/features/agreements-planner/blocks/simulation/types";
import type { PlannerCycleCommandContext } from "@/features/agreements-planner/commands/types";
import type { PlannerTotals } from "@/features/agreements-planner/types";

export interface TotalsSlice {
    /** `null`: a carga falhou na page. */
    data: PlannerTotals | null;
    onRetry: () => void;
}

export interface BoardSlice {
    cycles: CyclesSlice;
    totals: TotalsSlice;
    recurrences: RecurrencesSlice;
    simulation: SimulationSlice;
    commandContext: PlannerCycleCommandContext;
}

export interface BoardProps {
    board: BoardSlice;
    /** Período e filtros, acima da lista. */
    children: ReactNode;
}

export const TOTALS_ERROR = "Não foi possível carregar os totais do período.";
