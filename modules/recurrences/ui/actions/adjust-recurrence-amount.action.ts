"use server";

import { revalidatePath } from "next/cache";
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import { RecurrenceFactory } from "@/modules/recurrences/infra/factories/recurrence.factory";
import {
    AdjustRecurrenceAmountInputSchema,
    type AdjustRecurrenceAmountInput,
} from "@/modules/recurrences/models/schemas/recurrence-adjustment.schema";
import { failure, type Result } from "@/types/result.types";

export interface AdjustRecurrenceAmountActionResult {
    id: number;
    name: string;
    effectiveAt: string;
    amount: number;
}

export async function adjustRecurrenceAmountAction(
    input: AdjustRecurrenceAmountInput
): Promise<Result<AdjustRecurrenceAmountActionResult>> {
    const session = await SessionHandler.getSession();
    if (!session) return failure("Não autenticado");

    const parsed = AdjustRecurrenceAmountInputSchema.safeParse(input);
    if (!parsed.success) {
        return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");
    }

    const { balanceId, ...data } = parsed.data;
    const useCase = RecurrenceFactory.makeAdjustRecurrenceAmountUseCase();
    const result = await useCase.execute({
        session,
        balanceId,
        data,
    });

    if (!result.success) return result;

    revalidatePath("/recurrences", "layout");
    return result;
}
