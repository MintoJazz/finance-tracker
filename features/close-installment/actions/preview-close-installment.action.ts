"use server";

import type { InstallmentClosePreview } from "@/domain/installments/models/installment-close.schema";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { previewCloseInstallment } from "../factory";
import { CloseInstallmentSchema, type CloseInstallmentInput } from "../schemas/close-installment.schema";

/** O resumo que a confirmação mostra antes de encerrar. */
export async function previewCloseInstallmentAction(input: CloseInstallmentInput): Promise<Result<InstallmentClosePreview>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = CloseInstallmentSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    return previewCloseInstallment(session, parsed.data);
}
