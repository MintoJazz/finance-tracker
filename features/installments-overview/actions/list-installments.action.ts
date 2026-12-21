"use server";

import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { getSession } from "@/lib/server/session";
import type { Page } from "@/types/pagination.types";
import { failure, type Result } from "@/types/result.types";
import { listInstallments } from "../factory";
import { ListInstallmentsSchema, type ListInstallmentsInput } from "../schemas/list-installments.schema";

/** Próximas páginas da rolagem infinita (mobile). */
export async function listInstallmentsAction(input: ListInstallmentsInput): Promise<Result<Page<InstallmentSummary>>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = ListInstallmentsSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    return listInstallments(session, parsed.data);
}
