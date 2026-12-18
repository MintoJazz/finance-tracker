"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { adjustCardDeadlines } from "../factory";
import { AdjustCardDeadlinesSchema, type AdjustCardDeadlinesInput } from "../schemas/adjust-card-deadlines.schema";

export async function adjustCardDeadlinesAction(
    input: AdjustCardDeadlinesInput,
): Promise<Result<{ id: number; name: string; effectiveFrom: string }>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = AdjustCardDeadlinesSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const { id, ...data } = parsed.data;
    const result = await adjustCardDeadlines({ session, balanceId: id, data });
    if (result.success) {
        revalidatePath("/cards");
        revalidatePath("/cards/archived");
        revalidatePath(`/cards/${id}`);
    }

    return result;
}
