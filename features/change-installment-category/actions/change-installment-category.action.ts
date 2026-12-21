"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { changeInstallmentCategory } from "../factory";
import { ChangeInstallmentCategoryActionSchema, type ChangeInstallmentCategoryActionInput, type ChangeInstallmentCategoryResult } from "../schemas/change-installment-category.schema";

export async function changeInstallmentCategoryAction(input: ChangeInstallmentCategoryActionInput): Promise<Result<ChangeInstallmentCategoryResult>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = ChangeInstallmentCategoryActionSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await changeInstallmentCategory(session, parsed.data);
    if (result.success) {
        revalidatePath("/installments");
        revalidatePath(`/installments/${parsed.data.id}`);
        // O extrato do cartão mostra a categoria de cada lançamento.
        revalidatePath("/cards/[id]", "page");
        // A troca pode criar categoria ou subcategoria.
        revalidatePath("/categories");
    }

    return result;
}
