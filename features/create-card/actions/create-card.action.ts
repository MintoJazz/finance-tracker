"use server";

import { revalidatePath } from "next/cache";
import type { CardRef } from "@/domain/cards/models/card.schema";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { createCard } from "../factory";
import { CreateCardSchema, type CreateCardInput } from "../schemas/create-card.schema";

export async function createCardAction(input: CreateCardInput): Promise<Result<CardRef>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = CreateCardSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await createCard(session, parsed.data);
    if (result.success) {
        revalidatePath("/cards");
    }

    return result;
}
