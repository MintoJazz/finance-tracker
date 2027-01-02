import type { PlannerCycle } from "../types";

/** Só para os specs: um ciclo do planner, com o mínimo que cada caso muda. */
export const option = (id: number, name: string) => ({ id, name, icon: null, color: null });

export const plannerCycle = (id: number, amount: number, cycle: Partial<PlannerCycle> = {}): PlannerCycle => ({
    from: "2026-12-01",
    to: "2026-12-31",
    dueDate: "2026-12-10",
    title: `Acordo ${id}`,
    subtitle: null,
    agreement: { type: "ONE_TIME", target: option(id, `Acordo ${id}`) },
    isArchived: false,
    direction: "DEBIT",
    status: "PENDING",
    amount,
    paid: 0,
    transferred: null,
    remaining: amount,
    links: [],
    counterparty: null,
    category: option(90, "Moradia"),
    card: null,
    hasEntries: true,
    ...cycle,
});
