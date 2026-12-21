"use server";

import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import { getSession } from "@/lib/server/session";
import type { Page } from "@/types/pagination.types";
import { failure, type Result } from "@/types/result.types";
import { listRecurrences } from "../factory";
import { ListRecurrencesSchema, type ListRecurrencesInput } from "../schemas/list-recurrences.schema";

/** Próximas páginas da rolagem infinita (mobile). */
export async function listRecurrencesAction(input: ListRecurrencesInput): Promise<Result<Page<RecurrenceSummary>>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = ListRecurrencesSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    return listRecurrences(session, parsed.data);
}
