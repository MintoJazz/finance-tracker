import type { PlannerCycle } from "../types";
import type { LoadedPlannerCycle } from "./load-planner-cycles";

/** Só para os specs: um ciclo carregado, com o mínimo que cada caso muda. */
export const option = (id: number, name: string) => ({ id, name, icon: null, color: null });

export const loadedCycle = (
    id: number,
    amount: number,
    cycle: Partial<PlannerCycle> = {},
    extra: Partial<Omit<LoadedPlannerCycle, "cycle">> = {},
): LoadedPlannerCycle => ({
    category: option(90, "Moradia"),
    card: null,
    ...extra,
    cycle: {
        from: "2026-12-01",
        to: "2026-12-31",
        dueDate: "2026-12-10",
        title: `Acordo ${id}`,
        subtitle: null,
        agreement: { type: "ONE_TIME", target: option(id, `Acordo ${id}`) },
        direction: "DEBIT",
        status: "PENDING",
        amount,
        paid: 0,
        transferred: null,
        remaining: amount,
        links: [],
        counterparty: null,
        ...cycle,
    },
});
