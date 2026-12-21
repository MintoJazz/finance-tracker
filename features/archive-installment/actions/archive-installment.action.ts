"use server";

import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { archiveInstallment } from "../factory";
import { ArchiveInstallmentSchema, type ArchiveInstallmentInput, type ArchiveInstallmentResult } from "../schemas/archive-installment.schema";

export async function archiveInstallmentAction(input: ArchiveInstallmentInput): Promise<Result<ArchiveInstallmentResult>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = ArchiveInstallmentSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    return archiveInstallment(session, parsed.data);
}
