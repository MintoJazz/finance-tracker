"use server";

import { revalidatePath } from "next/cache";
import type { RecurrenceRef } from "@/domain/recurrences/models/recurrence.schema";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { setRecurrenceActive } from "../factory";
import {
    SetPlannerRecurrenceActiveSchema,
    type SetPlannerRecurrenceActiveInput,
} from "../schemas/set-recurrence-active.schema";

/**
 * Provisória, enquanto os dados são do mock: a action de `set-recurrence-active` grava no banco, e um
 * id do mock pode ser o de uma recorrência real. Na ligação, a tela passa a chamar aquela (DIR-FE-028).
 */
export async function setPlannerRecurrenceActiveAction(
    input: SetPlannerRecurrenceActiveInput,
): Promise<Result<RecurrenceRef & { isActive: boolean }>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = SetPlannerRecurrenceActiveSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await setRecurrenceActive(session, parsed.data);
    if (result.success) revalidatePath("/planner");

    return result;
}
