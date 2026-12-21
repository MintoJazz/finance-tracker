"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { adjustRecurrenceAmount } from "../factory";
import { AdjustRecurrenceAmountSchema, type AdjustRecurrenceAmountInput, type AdjustRecurrenceAmountResult } from "../schemas/adjust-recurrence-amount.schema";

export async function adjustRecurrenceAmountAction(input: AdjustRecurrenceAmountInput): Promise<Result<AdjustRecurrenceAmountResult>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = AdjustRecurrenceAmountSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await adjustRecurrenceAmount(session, parsed.data);
    if (result.success) {
        revalidatePath("/recurrences");
        revalidatePath(`/recurrences/${parsed.data.id}`);
    }

    return result;
}
