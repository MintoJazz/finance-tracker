"use server";

import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import { failure, type Result } from "@/types/result.types";
import { RecurrenceFactory } from "../../infra/factories/recurrence.factory";
import type { RecurrenceDetails } from "../../models/schemas/recurrence-details.schema";

export async function getRecurrenceProfileAction(
    balanceId: number
): Promise<Result<RecurrenceDetails>> {
    const session = await SessionHandler.getSession();
    if (!session) {
        return failure("Não autenticado");
    }

    return RecurrenceFactory.makeGetRecurrenceProfileUseCase().execute({
        session,
        balanceId,
    });
}
