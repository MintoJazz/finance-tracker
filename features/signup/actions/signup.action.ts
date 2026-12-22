"use server";

import { createSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { signup } from "../factory";
import { SignupSchema, type SignupInput, type SignupResultData } from "../schemas/signup.schema";

/** Cria a conta e já abre a sessão, para a etapa de avatar acontecer logada. */
export async function signupAction(input: SignupInput): Promise<Result<SignupResultData>> {
    const parsed = SignupSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await signup(parsed.data);
    if (!result.success) return result;

    await createSession(result.data.partyId, result.data.contextId);
    return result;
}
