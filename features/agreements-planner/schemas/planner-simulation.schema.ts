import { z } from "zod";
import { CycleAgreementTypeSchema } from "@/domain/cycles/models/cycle-list-item.schema";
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
