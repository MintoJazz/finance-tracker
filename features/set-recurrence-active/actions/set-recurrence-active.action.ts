"use server";

import { revalidatePath } from "next/cache";
import type { RecurrenceRef } from "@/domain/recurrences/models/recurrence.schema";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { setRecurrenceActive } from "../factory";
import { SetRecurrenceActiveSchema, type SetRecurrenceActiveInput } from "../schemas/set-recurrence-active.schema";

export async function setRecurrenceActiveAction(input: SetRecurrenceActiveInput): Promise<Result<RecurrenceRef & { isActive: boolean }>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = SetRecurrenceActiveSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await setRecurrenceActive(session, parsed.data);
    if (result.success) {
        revalidatePath("/recurrences");
        revalidatePath(`/recurrences/${parsed.data.id}`);
        // Desligar tira os ciclos projetados do planner, que também tem este interruptor.
        revalidatePath("/planner");
    }

    return result;
}
