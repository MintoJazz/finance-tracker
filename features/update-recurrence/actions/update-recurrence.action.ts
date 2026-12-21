"use server";

import { revalidatePath } from "next/cache";
import type { RecurrenceRef } from "@/domain/recurrences/models/recurrence.schema";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { updateRecurrence } from "../factory";
import { UpdateRecurrenceSchema, type UpdateRecurrenceInput } from "../schemas/update-recurrence.schema";

export async function updateRecurrenceAction(input: UpdateRecurrenceInput): Promise<Result<RecurrenceRef>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = UpdateRecurrenceSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await updateRecurrence(session, parsed.data);
    if (result.success) {
        revalidatePath("/recurrences");
        revalidatePath(`/recurrences/${parsed.data.id}`);
    }

    return result;
}
