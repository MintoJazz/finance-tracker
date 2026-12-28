"use server";

import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { getPlannerSimulation } from "../factory";
import { PlannerSimulationSchema, type PlannerSimulationInput } from "../schemas/planner-simulation.schema";
import type { PlannerSimulation } from "../types";

export async function getPlannerSimulationAction(input: PlannerSimulationInput): Promise<Result<PlannerSimulation>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = PlannerSimulationSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    return getPlannerSimulation(session, parsed.data);
}
