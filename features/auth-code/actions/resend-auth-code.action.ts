"use server";

import { headers } from "next/headers";
import { ChallengeIdSchema, type CodeTicket } from "@/domain/auth/models/challenge.schema";
import { getClientIp } from "@/lib/server/client-ip";
import { failure, type Result } from "@/types/result.types";
import { resendAuthCode } from "../factory";

/** Pede outro código para o mesmo pedido (cadastro ou troca de senha). */
export async function resendAuthCodeAction(challengeId: string): Promise<Result<CodeTicket>> {
    const parsed = ChallengeIdSchema.safeParse(challengeId);
    if (!parsed.success) return failure("Pedido inválido");

    return resendAuthCode({ challengeId: parsed.data, ip: getClientIp(await headers()) });
}
