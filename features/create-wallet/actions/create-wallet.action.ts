"use server";

import { revalidatePath } from "next/cache";
import type { WalletRef } from "@/domain/wallets/models/wallet.schema";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { createWallet } from "../factory";
import { CreateWalletSchema, type CreateWalletInput } from "../schemas/create-wallet.schema";

export async function createWalletAction(input: CreateWalletInput): Promise<Result<WalletRef>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = CreateWalletSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await createWallet(session, parsed.data);
    if (result.success) {
        revalidatePath("/wallets");
    }

    return result;
}
