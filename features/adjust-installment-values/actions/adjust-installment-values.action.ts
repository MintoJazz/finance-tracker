"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { adjustInstallmentValues } from "../factory";
import { AdjustInstallmentValuesActionSchema, type AdjustInstallmentValuesInput, type AdjustInstallmentValuesResult } from "../schemas/adjust-installment-values.schema";

export async function adjustInstallmentValuesAction(input: AdjustInstallmentValuesInput): Promise<Result<AdjustInstallmentValuesResult>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = AdjustInstallmentValuesActionSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await adjustInstallmentValues(session, parsed.data);
    if (result.success) {
        revalidatePath("/installments");
        revalidatePath(`/installments/${parsed.data.id}`);
        // O lançamento em fatura muda o limite usado e a fatura do cartão.
        revalidatePath("/cards");
        revalidatePath("/cards/[id]", "page");
    }

    return result;
}
