"use server";

import { revalidatePath } from "next/cache";
import type { RecurrenceRef } from "@/domain/recurrences/models/recurrence.schema";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { archiveRecurrence } from "../factory";
import { ArchiveRecurrenceSchema, type ArchiveRecurrenceInput } from "../schemas/archive-recurrence.schema";

export async function archiveRecurrenceAction(input: ArchiveRecurrenceInput): Promise<Result<RecurrenceRef>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = ArchiveRecurrenceSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await archiveRecurrence(session, parsed.data);
    if (result.success) {
        revalidatePath("/recurrences");
        revalidatePath("/recurrences/archived");
        revalidatePath(`/recurrences/${parsed.data.id}`);
    }

    return result;
}
