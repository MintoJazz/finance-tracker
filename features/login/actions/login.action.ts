"use server";

import { createSession } from "@/lib/server/session";
import { failure, success, type Result } from "@/types/result.types";
import { login } from "../factory";
import { LoginSchema, type LoginInput } from "../schemas/login.schema";

/** Autentica e grava a sessão; quem navega para a tela inicial é o cliente. */
export async function loginAction(input: LoginInput): Promise<Result<{ contextId: number }>> {
    const parsed = LoginSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await login(parsed.data);
    if (!result.success) return result;

    await createSession(result.data.partyId, result.data.contextId);
    return success({ contextId: result.data.contextId });
}
