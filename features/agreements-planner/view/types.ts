import type { PlannerCycles, PlannerRecurrence, PlannerTotals } from "@/features/agreements-planner/types";

export interface AgreementsPlannerInput {
    planner: PlannerCycles;
    /** `null`: a carga falhou, e só a seção mostra o erro. */
    totals: PlannerTotals | null;
    recurrences: PlannerRecurrence[] | null;
}

export type { AgreementsPlannerProps } from "@/features/agreements-planner/hooks/use-agreements-planner";
