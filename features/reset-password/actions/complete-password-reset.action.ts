"use server";

import { headers } from "next/headers";
import { getClientIp } from "@/lib/server/client-ip";
import { createSession } from "@/lib/server/session";
import { failure, success, type Result } from "@/types/result.types";
import { completePasswordReset } from "../factory";
import { CompleteResetSchema, type CompleteResetInput } from "../schemas/reset-password.schema";

/** Grava a senha nova e entra neste aparelho; os outros ficam desconectados. */
export async function completePasswordResetAction(input: CompleteResetInput): Promise<Result<{ signedIn: boolean }>> {
    const parsed = CompleteResetSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await completePasswordReset({ ...parsed.data, ip: getClientIp(await headers()) });
    if (!result.success) return result;

    const { partyId, contextId } = result.data;
    if (contextId === null) return success({ signedIn: false });

    await createSession(partyId, contextId);
    return success({ signedIn: true });
}
