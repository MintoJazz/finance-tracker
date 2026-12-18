"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { adjustCardLimit } from "../factory";
import { amountAdjustmentInputSchema, type AmountAdjustmentInput } from "@/domain/agreements/models/amount-adjustment.schema";

const AdjustCardLimitSchema = amountAdjustmentInputSchema("ID do cartão inválido");

export async function adjustCardLimitAction(
    input: AmountAdjustmentInput,
): Promise<Result<{ id: number; name: string; effectiveAt: string; amount: number }>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = AdjustCardLimitSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const { id } = parsed.data;
    const result = await adjustCardLimit(session, parsed.data);
    if (result.success) {
        revalidatePath("/cards");
        revalidatePath("/cards/archived");
        revalidatePath(`/cards/${id}`);
    }

    return result;
}
