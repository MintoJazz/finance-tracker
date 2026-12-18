"use server";

import type { GetBalanceMovementEntriesDTO } from "@/domain/movements/models/movement-entry.schema";
import type { CycleRange } from "@/domain/cycles/models/cycle-primitives.schema";
import { listCardStatementEntriesAction } from "@/features/card-profile/actions/list-card-statement-entries.action";
import { getSession } from "@/lib/server/session";
import { failure } from "@/types/result.types";

export async function getCycleMovementEntriesAction(dto: GetBalanceMovementEntriesDTO & { range?: CycleRange }) {
    if (!(await getSession())) return failure("Não autenticado");
    return listCardStatementEntriesAction({
        cardId: dto.balanceId,
        pageRequest: dto.pageRequest,
        filter: { ...dto.filter, from: dto.filter?.from ?? dto.range?.from, to: dto.filter?.to ?? dto.range?.to },
    });
}
