"use server";

import type { MovementStatement } from "@/domain/movements/models/movement-list-item.schema";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { listCardStatementEntries } from "../factory";
import {
    ListCardStatementEntriesSchema,
    type ListCardStatementEntriesInput,
} from "../schemas/list-card-statement-entries.schema";

export async function listCardStatementEntriesAction(
    input: ListCardStatementEntriesInput,
): Promise<Result<MovementStatement>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = ListCardStatementEntriesSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    return listCardStatementEntries(session, parsed.data);
}
