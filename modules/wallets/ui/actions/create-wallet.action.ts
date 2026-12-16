"use server";

import { CreateWalletSchema, type CreateWalletInput } from "@/features/create-wallet/schemas/create-wallet.schema";
import { failure, Result } from "@/types/result.types";
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import { createWallet } from "@/features/create-wallet/factory";
import { revalidatePath } from "next/cache";

export interface CreateWalletActionResult {
    id: number;
    name: string;
}

export async function createWalletAction(
    formData: CreateWalletInput
): Promise<Result<CreateWalletActionResult>> {
    const session = await SessionHandler.getSession();
    if (!session) return failure("Não autenticado");

    const parsed = CreateWalletSchema.safeParse(formData);
    if (!parsed.success) {
        return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");
    }

    const result = await createWallet(session, parsed.data);

    if (result.success) revalidatePath("/wallets", "layout");

    return result;
}
