"use server";

import { failure, Result } from "@/types/result.types";
import { WalletDetails } from "@/domain/wallets/models/wallet-details.schema";
import { GetWalletProfileSchema } from "@/domain/wallets/models/wallet-details.schema";
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import { WalletFactory } from "@/modules/wallets/infra/factories/wallet.factory";

export async function getWalletProfileAction(id: number): Promise<Result<WalletDetails>> {
    const session = await SessionHandler.getSession();
    if (!session) return failure("Não autenticado");

    const parsed = GetWalletProfileSchema.safeParse({ id });
    if (!parsed.success) {
        return failure(parsed.error.issues[0]?.message ?? "Identificador da carteira inválido");
    }

    const useCase = WalletFactory.makeGetWalletProfileUseCase();
    return await useCase.execute({
        session,
        walletId: parsed.data.id,
    });
}