"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { adjustCardLimit } from "../factory";
import { AdjustCardLimitSchema, type AdjustCardLimitInput } from "../schemas/adjust-card-limit.schema";

export async function adjustCardLimitAction(
    input: AdjustCardLimitInput,
): Promise<Result<{ id: number; name: string; effectiveAt: string; amount: number }>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = AdjustCardLimitSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const { id, ...data } = parsed.data;
    const result = await adjustCardLimit({ session, balanceId: id, data });
    if (result.success) {
        revalidatePath("/cards");
        revalidatePath("/cards/archived");
        revalidatePath(`/cards/${id}`);
    }

    return result;
}
