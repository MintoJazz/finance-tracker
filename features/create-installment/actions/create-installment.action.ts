"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { createInstallment } from "../factory";
import { InstallmentFormSchema, type CreateInstallmentResult, type InstallmentFormValues } from "../schemas/create-installment.schema";

export async function createInstallmentAction(input: InstallmentFormValues): Promise<Result<CreateInstallmentResult>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = InstallmentFormSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await createInstallment(session, parsed.data);
    if (result.success) {
        revalidatePath("/installments");
        // Em fatura, o limite usado e a fatura do cartão mudam.
        revalidatePath("/cards");
        revalidatePath("/cards/[id]", "page");
    }

    return result;
}
