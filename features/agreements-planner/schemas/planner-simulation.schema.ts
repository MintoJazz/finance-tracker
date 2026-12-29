import { z } from "zod";
import { CycleAgreementTypeSchema, type CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CivilDateSchema } from "@/lib/schemas/civil-date.schema";
import { idSchema } from "@/lib/schemas/id.schema";

/** O que identifica um ciclo entre acordos: o acordo e o início. O nome se repete na recorrência semanal. */
export const PlannerCycleRefSchema = z.object({
    type: CycleAgreementTypeSchema,
    id: idSchema("Acordo inválido"),
    from: CivilDateSchema,
});

/** Ciclos escolhidos para simular; podem ser de períodos diferentes. */
export const PlannerSimulationSchema = z.object({
    cycles: z.array(PlannerCycleRefSchema),
});

export type PlannerCycleRef = z.infer<typeof PlannerCycleRefSchema>;
export type PlannerSimulationInput = z.infer<typeof PlannerSimulationSchema>;

/** `null` quando o ciclo não traz o acordo, o que não acontece no planner. */
export const toPlannerCycleRef = ({ agreement, from }: CycleListItem): PlannerCycleRef | null =>
    agreement && { type: agreement.type, id: agreement.target.id, from };

/** Texto único de cada ciclo, para comparar referências. */
export const plannerCycleRefKey = ({ type, id, from }: PlannerCycleRef) => `${type}:${id}:${from}`;

/** O mesmo texto, a partir do ciclo da lista. */
export const plannerCycleKey = (item: CycleListItem) => {
    const ref = toPlannerCycleRef(item);
    return ref && plannerCycleRefKey(ref);
};
