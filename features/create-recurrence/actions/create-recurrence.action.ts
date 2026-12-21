"use server";

import { revalidatePath } from "next/cache";
import type { RecurrenceRef } from "@/domain/recurrences/models/recurrence.schema";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { createRecurrence } from "../factory";
import { CreateRecurrenceSchema, type CreateRecurrenceFormValues } from "../schemas/create-recurrence.schema";

export async function createRecurrenceAction(input: CreateRecurrenceFormValues): Promise<Result<RecurrenceRef>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = CreateRecurrenceSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await createRecurrence(session, parsed.data);
    if (result.success) {
        revalidatePath("/recurrences");
    }

    return result;
}
