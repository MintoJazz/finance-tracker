"use server";

import { revalidatePath } from "next/cache";
import type { WalletRef } from "@/domain/wallets/models/wallet.schema";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { archiveWallet } from "../factory";
import { ArchiveWalletSchema, type ArchiveWalletInput } from "../schemas/archive-wallet.schema";

export async function archiveWalletAction(input: ArchiveWalletInput): Promise<Result<WalletRef>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = ArchiveWalletSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await archiveWallet(session, parsed.data);
    if (result.success) {
        revalidatePath("/wallets");
        revalidatePath("/wallets/archived");
        revalidatePath(`/wallets/${parsed.data.id}`);
    }

    return result;
}
