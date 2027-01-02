"use server";

import { headers } from "next/headers";
import type { CodeTicket } from "@/domain/auth/models/challenge.schema";
import { getClientIp } from "@/lib/server/client-ip";
import { failure, type Result } from "@/types/result.types";
import { startSignup } from "../factory";
import { SignupSchema, type SignupInput } from "../schemas/signup.schema";

/** Recebe os dados do cadastro e envia o código por e-mail. */
export async function startSignupAction(input: SignupInput): Promise<Result<CodeTicket>> {
    const parsed = SignupSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    return startSignup({ ...parsed.data, ip: getClientIp(await headers()) });
}
