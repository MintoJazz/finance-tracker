"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { recordCycleBill } from "../factory";
import { RecordCycleBillSchema, type RecordCycleBillInput } from "../schemas/record-cycle-bill.schema";

export async function recordCycleBillAction(input: RecordCycleBillInput): Promise<Result<void>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = RecordCycleBillSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await recordCycleBill(session, parsed.data);
    if (result.success) {
        revalidatePath("/planner");
        revalidatePath("/operations");
        revalidatePath("/recurrences");
        revalidatePath("/recurrences/[id]", "page");
    }

    return result;
}
