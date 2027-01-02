"use server";

import { headers } from "next/headers";
import { getClientIp } from "@/lib/server/client-ip";
import { createSession } from "@/lib/server/session";
import { failure, success, type Result } from "@/types/result.types";
import { login } from "../factory";
import { LoginSchema, type LoginInput, type LoginOutcome } from "../schemas/login.schema";

/** Autentica e grava a sessão; quem navega para a tela inicial é o cliente. */
export async function loginAction(input: LoginInput): Promise<Result<LoginOutcome>> {
    const parsed = LoginSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await login({ ...parsed.data, ip: getClientIp(await headers()) });
    if (!result.success) return result;
    if (result.data.status === "blocked") return success(result.data);

    await createSession(result.data.partyId, result.data.contextId);
    return success({ status: "signed-in" });
}
