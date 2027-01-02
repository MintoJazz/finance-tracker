"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { discardInstallment } from "../factory";
import { DiscardInstallmentSchema, type DiscardInstallmentInput } from "../schemas/discard-installment.schema";

export async function discardInstallmentAction(input: DiscardInstallmentInput): Promise<Result<void>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = DiscardInstallmentSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await discardInstallment(session, parsed.data);
    if (result.success) {
        revalidatePath("/installments");
        revalidatePath(`/installments/${parsed.data.id}`);
        revalidatePath("/planner");
        // As parcelas saem das faturas e devolvem o limite do cartão.
        revalidatePath("/cards");
        revalidatePath("/cards/[id]", "page");
    }

    return result;
}
