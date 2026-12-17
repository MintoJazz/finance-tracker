"use server";

import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { getSession } from "@/lib/server/session";
import type { Page } from "@/types/pagination.types";
import { failure, type Result } from "@/types/result.types";
import { listWallets } from "../factory";
import { ListWalletsSchema, type ListWalletsInput } from "../schemas/list-wallets.schema";

export async function listWalletsAction(input: ListWalletsInput): Promise<Result<Page<WalletSummary>>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = ListWalletsSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    return listWallets(session, parsed.data);
}
