"use server";

// Provisório até a etapa 6: a view legada do perfil rebusca no cliente.
import { getRecurrenceCycles } from "@/features/recurrence-profile/factory";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import type { RecurrenceCycleFilters, RecurrenceCyclesResult } from "../../models/schemas/recurrence-cycle-filters.schema";

export async function getRecurrenceCyclesAction(
    balanceId: number,
    filters?: Partial<RecurrenceCycleFilters>
): Promise<Result<RecurrenceCyclesResult>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    return getRecurrenceCycles(session, balanceId, filters);
}
