"use server";

import { headers } from "next/headers";
import type { CodeTicket } from "@/domain/auth/models/challenge.schema";
import { getClientIp } from "@/lib/server/client-ip";
import { failure, type Result } from "@/types/result.types";
import { startPasswordReset } from "../factory";
import { RequestResetSchema, type RequestResetInput } from "../schemas/reset-password.schema";

/** Pede o código de troca de senha. */
export async function startPasswordResetAction(input: RequestResetInput): Promise<Result<CodeTicket>> {
    const parsed = RequestResetSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    return startPasswordReset({ email: parsed.data.email, ip: getClientIp(await headers()) });
}
