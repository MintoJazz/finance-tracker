"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { updateInstallmentName } from "../factory";
import { UpdateInstallmentNameActionSchema, type UpdateInstallmentNameActionInput, type UpdateInstallmentNameResult } from "../schemas/update-installment-name.schema";

export async function updateInstallmentNameAction(input: UpdateInstallmentNameActionInput): Promise<Result<UpdateInstallmentNameResult>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = UpdateInstallmentNameActionSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await updateInstallmentName(session, parsed.data);
    if (result.success) {
        revalidatePath("/installments");
        revalidatePath(`/installments/${parsed.data.id}`);
        // O nome aparece nas descrições dos lançamentos do cartão.
        revalidatePath("/cards/[id]", "page");
    }

    return result;
}
