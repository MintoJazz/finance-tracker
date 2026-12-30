"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import type { PlanResult } from "@/domain/operations/models/operation-plan";
import { executeOperation } from "../factory";

/** Grava a operação do rascunho. A validação é do servidor, de novo, pelas regras (nunca confia no cliente). */
export async function executeOperationAction(draft: unknown): Promise<Result<PlanResult>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const result = await executeOperation(session, draft);
    if (result.success) {
        revalidatePath("/planner");
        revalidatePath("/wallets");
        revalidatePath("/wallets/[id]", "page");
        revalidatePath("/cards");
        revalidatePath("/cards/[id]", "page");
        revalidatePath("/recurrences");
        revalidatePath("/recurrences/[id]", "page");
        revalidatePath("/installments");
        revalidatePath("/installments/[id]", "page");
        revalidatePath("/operations");
    }

    return result;
}
