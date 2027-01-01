"use server";

import { revalidatePath } from "next/cache";
import { CycleRefSchema, type CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { waiveCycle } from "../factory";

export async function waiveCycleAction(input: CycleRef): Promise<Result<void>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = CycleRefSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await waiveCycle(session, parsed.data);
    if (result.success) {
        revalidatePath("/planner");
        revalidatePath("/recurrences");
        revalidatePath("/recurrences/[id]", "page");
    }

    return result;
}
