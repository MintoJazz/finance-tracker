"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { updateOneTime } from "../factory";
import { UpdateOneTimeSchema, type UpdateOneTimeInput } from "../schemas/update-one-time.schema";

export async function updateOneTimeAction(input: UpdateOneTimeInput): Promise<Result<void>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = UpdateOneTimeSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await updateOneTime(session, parsed.data);
    if (result.success) {
        revalidatePath("/planner");
        revalidatePath("/operations");
        // A descrição e a categoria aparecem nos extratos de quem pagou.
        revalidatePath("/wallets/[id]", "page");
        revalidatePath("/cards/[id]", "page");
    }

    return result;
}
