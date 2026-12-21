"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { adjustRecurrenceDeadlines } from "../factory";
import { AdjustRecurrenceDeadlinesSchema, type AdjustRecurrenceDeadlinesInput, type AdjustRecurrenceDeadlinesResult } from "../schemas/adjust-recurrence-deadlines.schema";

export async function adjustRecurrenceDeadlinesAction(input: AdjustRecurrenceDeadlinesInput): Promise<Result<AdjustRecurrenceDeadlinesResult>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = AdjustRecurrenceDeadlinesSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await adjustRecurrenceDeadlines(session, parsed.data);
    if (result.success) {
        revalidatePath("/recurrences");
        revalidatePath(`/recurrences/${parsed.data.id}`);
    }

    return result;
}
