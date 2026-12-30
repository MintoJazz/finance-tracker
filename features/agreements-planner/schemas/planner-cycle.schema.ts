import { z } from "zod";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CycleRefSchema, type CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import type { PlannerCycle } from "../types";

/** Ciclos escolhidos que a simulação relê; podem ser de períodos diferentes. */
export const PlannerBaselineInputSchema = z.object({
    cycles: z.array(CycleRefSchema),
});
export type PlannerBaselineInput = z.infer<typeof PlannerBaselineInputSchema>;

export const toPlannerCycleRef = ({ agreement, from }: PlannerCycle): CycleRef => ({ type: agreement.type, id: agreement.target.id, from });

/** Texto único de cada ciclo, para comparar referências: o nome se repete na recorrência semanal. */
export const plannerCycleRefKey = ({ type, id, from }: CycleRef) => `${type}:${id}:${from}`;

/** O mesmo texto, a partir do ciclo da lista; `null` quando ele não traz o acordo, o que não acontece no planner. */
export const plannerCycleKey = ({ agreement, from }: CycleListItem) =>
    agreement && plannerCycleRefKey({ type: agreement.type, id: agreement.target.id, from });

const byText = (a: string, b: string) => a.localeCompare(b, "pt-BR");

/** A ordem do planner: por vencimento e, no mesmo dia, pelo nome. Na simulação, é a ordem dos pagamentos. */
export const comparePlannerCycles = (a: PlannerCycle, b: PlannerCycle) =>
    byText(a.dueDate ?? "", b.dueDate ?? "") ||
    byText(a.title, b.title) ||
    a.agreement.target.id - b.agreement.target.id ||
    byText(a.from, b.from);
