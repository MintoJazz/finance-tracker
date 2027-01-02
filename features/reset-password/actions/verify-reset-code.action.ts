"use server";

import { VerifyCodeSchema, type VerifyCodeInput } from "@/domain/auth/models/challenge.schema";
import { failure, type Result } from "@/types/result.types";
import { verifyResetCode } from "../factory";

/** Confere o código e devolve a permissão para gravar a senha nova. */
export async function verifyResetCodeAction(input: VerifyCodeInput): Promise<Result<{ grantId: string }>> {
    const parsed = VerifyCodeSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Código inválido");

    return verifyResetCode(parsed.data);
}
