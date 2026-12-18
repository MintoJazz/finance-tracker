"use server";

import { revalidatePath } from "next/cache";
import type { CardRef } from "@/domain/cards/models/card.schema";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { restoreCard } from "../factory";
import { RestoreCardSchema, type RestoreCardInput } from "../schemas/restore-card.schema";

export async function restoreCardAction(input: RestoreCardInput): Promise<Result<CardRef>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = RestoreCardSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await restoreCard(session, parsed.data);
    if (result.success) {
        revalidatePath("/cards");
        revalidatePath("/cards/archived");
        revalidatePath(`/cards/${parsed.data.id}`);
    }

    return result;
}
