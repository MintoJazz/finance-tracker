"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { restoreInstallment } from "../factory";
import { RestoreInstallmentSchema, type RestoreInstallmentInput } from "../schemas/restore-installment.schema";

export async function restoreInstallmentAction(input: RestoreInstallmentInput): Promise<Result<void>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = RestoreInstallmentSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await restoreInstallment(session, parsed.data);
    if (result.success) {
        revalidatePath("/installments");
        revalidatePath("/installments/archived");
        revalidatePath(`/installments/${parsed.data.id}`);
        revalidatePath("/planner");
    }

    return result;
}
