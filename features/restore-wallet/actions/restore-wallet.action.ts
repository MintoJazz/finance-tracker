"use server";

import { RestoreWalletSchema, type RestoreWalletInput } from "@/features/restore-wallet/schemas/restore-wallet.schema";
import { failure, Result } from "@/types/result.types";
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import { restoreWallet } from "@/features/restore-wallet/factory";
import { revalidatePath } from "next/cache";

export interface RestoreWalletActionResult {
    id: number;
    name: string;
}

export async function restoreWalletAction(
    input: RestoreWalletInput
): Promise<Result<RestoreWalletActionResult>> {
    const session = await SessionHandler.getSession();
    if (!session) return failure("Não autenticado");

    const parsed = RestoreWalletSchema.safeParse(input);
    if (!parsed.success) {
        return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");
    }

    const result = await restoreWallet(session, parsed.data);

    if (result.success) {
        revalidatePath("/wallets", "layout");
    }

    return result;
}
