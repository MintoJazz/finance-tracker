"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { adjustInstallmentDeadlines } from "../factory";
import { AdjustInstallmentDeadlinesActionSchema, type AdjustInstallmentDeadlinesInput, type AdjustInstallmentDeadlinesResult } from "../schemas/adjust-installment-deadlines.schema";

export async function adjustInstallmentDeadlinesAction(input: AdjustInstallmentDeadlinesInput): Promise<Result<AdjustInstallmentDeadlinesResult>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = AdjustInstallmentDeadlinesActionSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await adjustInstallmentDeadlines(session, parsed.data);
    if (result.success) {
        revalidatePath("/installments");
        revalidatePath(`/installments/${parsed.data.id}`);
    }

    return result;
}
