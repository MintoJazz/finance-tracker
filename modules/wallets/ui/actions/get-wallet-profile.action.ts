"use server";

import { getWalletDetails } from "@/features/wallet-profile/factory";
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import type { WalletDetails } from "@/domain/wallets/models/wallet-details.schema";
import { idSchema } from "@/lib/schemas/id.schema";
import { failure, type Result } from "@/types/result.types";

export async function getWalletProfileAction(id: number): Promise<Result<WalletDetails>> {
    const session = await SessionHandler.getSession();
    if (!session) return failure("Não autenticado");

    const parsed = idSchema("ID da carteira inválido").safeParse(id);
    if (!parsed.success) {
        return failure(parsed.error.issues[0]?.message ?? "Identificador da carteira inválido");
    }

    const result = await getWalletDetails(session, parsed.data);
    if (!result.success) return result;
    return result.data ? { success: true, data: result.data } : failure("Carteira não encontrada.");
}
