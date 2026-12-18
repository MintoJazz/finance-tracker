"use server";

import type { CardSummary } from "@/domain/cards/models/card.schema";
import type { Page } from "@/types/pagination.types";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { listCards } from "../factory";
import { ListCardsSchema, type ListCardsInput } from "../schemas/list-cards.schema";

export async function listCardsAction(input: ListCardsInput): Promise<Result<Page<CardSummary>>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = ListCardsSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    return listCards(session, parsed.data);
}
