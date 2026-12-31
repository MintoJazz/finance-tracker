"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { cancelOneTime } from "../factory";
import { CancelOneTimeSchema, type CancelOneTimeInput } from "../schemas/cancel-one-time.schema";

export async function cancelOneTimeAction(input: CancelOneTimeInput): Promise<Result<void>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = CancelOneTimeSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await cancelOneTime(session, parsed.data);
    if (result.success) {
        revalidatePath("/planner");
        revalidatePath("/operations");
    }

    return result;
}
