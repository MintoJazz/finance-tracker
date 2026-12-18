"use server";

import { revalidatePath } from "next/cache";
import type { CardRef } from "@/domain/cards/models/card.schema";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { updateCard } from "../factory";
import { UpdateCardSchema, type UpdateCardInput } from "../schemas/update-card.schema";

export async function updateCardAction(input: UpdateCardInput): Promise<Result<CardRef>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = UpdateCardSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await updateCard(session, parsed.data);
    if (result.success) {
        revalidatePath("/cards");
        revalidatePath("/cards/archived");
        revalidatePath(`/cards/${parsed.data.id}`);
    }

    return result;
}
