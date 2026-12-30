"use server";

import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { getPlannerBaseline } from "../factory";
import { PlannerBaselineInputSchema, type PlannerBaselineInput } from "../schemas/planner-cycle.schema";
import type { PlannerBaselineAnswer } from "../types";

export async function getPlannerBaselineAction(input: PlannerBaselineInput): Promise<Result<PlannerBaselineAnswer>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = PlannerBaselineInputSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    return getPlannerBaseline(session, parsed.data);
}
