"use server";

import { revalidatePath } from "next/cache";
import type { InstallmentClosePreview } from "@/domain/installments/models/installment-close.schema";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { closeInstallment } from "../factory";
import { CloseInstallmentSchema, type CloseInstallmentInput } from "../schemas/close-installment.schema";

export async function closeInstallmentAction(input: CloseInstallmentInput): Promise<Result<InstallmentClosePreview>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = CloseInstallmentSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await closeInstallment(session, parsed.data);
    if (result.success) {
        revalidatePath("/installments");
        revalidatePath(`/installments/${parsed.data.id}`);
        revalidatePath("/planner");
        // A parcela cancelada em fatura devolve limite e sai da fatura do cartão.
        revalidatePath("/cards");
        revalidatePath("/cards/[id]", "page");
    }

    return result;
}
