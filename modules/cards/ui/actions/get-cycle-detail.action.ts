"use server";

import type { CycleDetail } from "@/domain/cycles/models/cycle-detail.schema";
import type { CycleRange } from "@/domain/cycles/models/cycle-primitives.schema";
import { getCardCycleDetail } from "@/features/card-profile/factory";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";

export async function getCycleDetailAction({
    balanceId,
    range,
}: {
    balanceId: number;
    range?: CycleRange;
}): Promise<Result<CycleDetail>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");
    return getCardCycleDetail(session, { cardId: balanceId, range });
}
