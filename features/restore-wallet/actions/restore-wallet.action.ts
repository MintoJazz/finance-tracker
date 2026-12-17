"use server";

import { revalidatePath } from "next/cache";
import type { WalletRef } from "@/domain/wallets/models/wallet.schema";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { restoreWallet } from "../factory";
import { RestoreWalletSchema, type RestoreWalletInput } from "../schemas/restore-wallet.schema";

export async function restoreWalletAction(input: RestoreWalletInput): Promise<Result<WalletRef>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = RestoreWalletSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await restoreWallet(session, parsed.data);
    if (result.success) {
        revalidatePath("/wallets");
        revalidatePath("/wallets/archived");
        revalidatePath(`/wallets/${parsed.data.id}`);
    }

    return result;
}
