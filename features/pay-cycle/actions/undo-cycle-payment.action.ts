"use server";

import { revalidatePath } from "next/cache";
import { CycleRefSchema, type CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { undoCyclePayment } from "../factory";

export async function undoCyclePaymentAction(input: CycleRef): Promise<Result<void>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = CycleRefSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await undoCyclePayment(session, parsed.data);
    if (result.success) {
        revalidatePath("/planner");
        revalidatePath("/wallets");
        revalidatePath("/wallets/[id]", "page");
        revalidatePath("/cards");
        revalidatePath("/cards/[id]", "page");
        revalidatePath("/recurrences");
        revalidatePath("/recurrences/[id]", "page");
        revalidatePath("/installments");
        revalidatePath("/installments/[id]", "page");
    }

    return result;
}
