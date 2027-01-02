"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { archiveInstallment } from "../factory";
import { ArchiveInstallmentSchema, type ArchiveInstallmentInput } from "../schemas/archive-installment.schema";

export async function archiveInstallmentAction(input: ArchiveInstallmentInput): Promise<Result<void>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = ArchiveInstallmentSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await archiveInstallment(session, parsed.data);
    if (result.success) {
        revalidatePath("/installments");
        revalidatePath("/installments/archived");
        revalidatePath(`/installments/${parsed.data.id}`);
        revalidatePath("/planner");
    }

    return result;
}
