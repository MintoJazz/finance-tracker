"use server";

import {
    ListWalletStatementEntriesSchema,
    type ListWalletStatementEntriesInput,
} from "@/features/wallet-profile/schemas/list-wallet-statement-entries.schema";
import { failure, Result } from "@/types/result.types";
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import type { MovementStatement } from "@/domain/movements/models/movement-list-item.schema";
import { MovementFactory } from "@/modules/movements/infra/factories/movement.factory";

export async function getWalletMovementsAction(
    dto: ListWalletStatementEntriesInput
): Promise<Result<MovementStatement>> {
    const session = await SessionHandler.getSession();
    if (!session) return failure("Não autenticado");

    const parsed = ListWalletStatementEntriesSchema.safeParse(dto);
    if (!parsed.success) {
        return failure(
            parsed.error.issues[0]?.message ??
                "Parâmetros de busca de movimentações inválidos"
        );
    }

    const useCase = MovementFactory.makeGetWalletStatementUseCase();
    return await useCase.execute({
        session,
        walletId: parsed.data.walletId,
        pageRequest: {
            page: parsed.data.pageRequest.page ?? 1,
            pageSize: parsed.data.pageRequest.pageSize ?? 50,
        },
        filter: parsed.data.filter,
    });
}