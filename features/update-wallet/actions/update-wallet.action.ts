"use server";

import { UpdateWalletSchema, type UpdateWalletInput } from "@/features/update-wallet/schemas/update-wallet.schema";
import { failure, Result } from "@/types/result.types";
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import { updateWallet } from "@/features/update-wallet/factory";
import { revalidatePath } from "next/cache";

export interface UpdateWalletActionResult {
    id: number;
    name: string;
}

export async function updateWalletAction(
    input: UpdateWalletInput
): Promise<Result<UpdateWalletActionResult>> {
    const session = await SessionHandler.getSession();
    if (!session) return failure("Não autenticado");

    const parsed = UpdateWalletSchema.safeParse(input);
    if (!parsed.success) {
        return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");
    }

    const result = await updateWallet(session, parsed.data);

    if (result.success) {
        revalidatePath("/wallets", "layout");
    }

    return result;
}
