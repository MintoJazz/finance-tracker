"use server";

import { VerifyCodeSchema, type VerifyCodeInput } from "@/domain/auth/models/challenge.schema";
import { createSession } from "@/lib/server/session";
import { failure, success, type Result } from "@/types/result.types";
import { completeSignup } from "../factory";

/** Confirma o código, cria a conta e já abre a sessão, para a etapa de foto acontecer logada. */
export async function completeSignupAction(input: VerifyCodeInput): Promise<Result<void>> {
    const parsed = VerifyCodeSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Código inválido");

    const result = await completeSignup(parsed.data);
    if (!result.success) return result;

    await createSession(result.data.partyId, result.data.contextId);
    return success(undefined);
}
