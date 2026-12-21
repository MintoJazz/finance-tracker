"use server";

import { revalidatePath } from "next/cache";
import type { RecurrenceRef } from "@/domain/recurrences/models/recurrence.schema";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { restoreRecurrence } from "../factory";
import { RestoreRecurrenceSchema, type RestoreRecurrenceInput } from "../schemas/restore-recurrence.schema";

export async function restoreRecurrenceAction(input: RestoreRecurrenceInput): Promise<Result<RecurrenceRef>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = RestoreRecurrenceSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await restoreRecurrence(session, parsed.data);
    if (result.success) {
        revalidatePath("/recurrences");
        revalidatePath("/recurrences/archived");
        revalidatePath(`/recurrences/${parsed.data.id}`);
    }

    return result;
}
