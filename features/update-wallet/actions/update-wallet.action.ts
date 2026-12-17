"use server";

import { revalidatePath } from "next/cache";
import type { WalletRef } from "@/domain/wallets/models/wallet.schema";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { updateWallet } from "../factory";
import { UpdateWalletSchema, type UpdateWalletInput } from "../schemas/update-wallet.schema";

export async function updateWalletAction(input: UpdateWalletInput): Promise<Result<WalletRef>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = UpdateWalletSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await updateWallet(session, parsed.data);
    if (result.success) {
        revalidatePath("/wallets");
        revalidatePath(`/wallets/${parsed.data.id}`);
    }

    return result;
}
