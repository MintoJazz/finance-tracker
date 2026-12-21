"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { changeInstallmentCard } from "../factory";
import { ChangeInstallmentCardActionSchema, type ChangeInstallmentCardInput, type ChangeInstallmentCardResult } from "../schemas/change-installment-card.schema";

export async function changeInstallmentCardAction(input: ChangeInstallmentCardInput): Promise<Result<ChangeInstallmentCardResult>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = ChangeInstallmentCardActionSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await changeInstallmentCard(session, parsed.data);
    if (result.success) {
        revalidatePath("/installments");
        revalidatePath(`/installments/${parsed.data.id}`);
        // O lançamento em fatura muda o limite usado e a fatura do cartão.
        revalidatePath("/cards");
        revalidatePath("/cards/[id]", "page");
    }

    return result;
}
