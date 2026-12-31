"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { updateInstallment } from "../factory";
import { UpdateInstallmentActionSchema, type UpdateInstallmentActionInput, type UpdateInstallmentResult } from "../schemas/update-installment.schema";

export async function updateInstallmentAction(input: UpdateInstallmentActionInput): Promise<Result<UpdateInstallmentResult>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = UpdateInstallmentActionSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await updateInstallment(session, parsed.data);
    if (result.success) {
        revalidatePath("/installments");
        revalidatePath(`/installments/${parsed.data.id}`);
        // O nome aparece nas descrições dos lançamentos do cartão.
        revalidatePath("/cards/[id]", "page");
    }

    return result;
}
