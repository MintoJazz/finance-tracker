"use server";

import type { MovementStatement } from "@/domain/movements/models/movement-list-item.schema";
import { listWalletStatementEntries } from "@/features/wallet-profile/factory";
import {
    ListWalletStatementEntriesSchema,
    type ListWalletStatementEntriesInput,
} from "@/features/wallet-profile/schemas/list-wallet-statement-entries.schema";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";

export async function listWalletStatementEntriesAction(
    input: ListWalletStatementEntriesInput
): Promise<Result<MovementStatement>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = ListWalletStatementEntriesSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0].message);

    const { walletId, pageRequest, filter } = parsed.data;
    return listWalletStatementEntries(session, {
        walletId,
        pageRequest: { page: pageRequest.page ?? 1, pageSize: pageRequest.pageSize ?? 50 },
        filter,
    });
}
