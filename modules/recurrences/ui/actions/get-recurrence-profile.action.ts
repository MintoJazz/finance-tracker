"use server";

// Provisório até a etapa 6: a view legada do perfil rebusca no cliente.
import { getRecurrence } from "@/features/recurrence-profile/factory";
import type { RecurrenceDetails } from "@/domain/recurrences/models/recurrence.schema";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";

export async function getRecurrenceProfileAction(balanceId: number): Promise<Result<RecurrenceDetails>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const result = await getRecurrence(session, balanceId);
    if (!result.success) return result;
    return result.data ? { success: true, data: result.data } : failure("Recorrência não encontrada.");
}
