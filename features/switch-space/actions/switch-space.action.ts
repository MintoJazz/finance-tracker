"use server";

import { revalidatePath } from "next/cache";
import { createSession, getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { switchSpace } from "../factory";
import { SwitchSpaceSchema, type SwitchSpaceInput } from "../schemas/switch-space.schema";

/** Troca o espaço ativo: confirma o vínculo, regrava a sessão e revalida o layout inteiro. */
export async function switchSpaceAction(input: SwitchSpaceInput): Promise<Result<{ contextId: number }>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = SwitchSpaceSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Espaço inválido");

    const result = await switchSpace(session, parsed.data.targetContextId);
    if (!result.success) return result;

    await createSession(session.partyId, result.data.contextId);
    // revalidate-layout: trocar de espaço muda a sessão e todos os dados de todas as telas.
    revalidatePath("/", "layout");
    return result;
}
