"use server";

import { revalidatePath } from "next/cache";
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import type { AdjustInstallmentDeadlinesResult } from "@/modules/installments/application/use-cases/adjust-installment-deadlines.use-case";
import { InstallmentFactory } from "@/modules/installments/infra/factories/installment.factory";
import {
    AdjustMonthlyDueDaySchema,
    type AdjustMonthlyDueDayValues,
} from "@/modules/installments/models/schemas/installment-deadlines.schema";
import { failure, type Result } from "@/types/result.types";

export async function adjustInstallmentDeadlinesAction(
    id: number,
    payload: AdjustMonthlyDueDayValues
): Promise<Result<AdjustInstallmentDeadlinesResult>> {
    const session = await SessionHandler.getSession();
    if (!session) return failure("Não autenticado");

    if (!Number.isInteger(id) || id <= 0) {
        return failure("Parcelamento inválido.");
    }

    const parsed = AdjustMonthlyDueDaySchema.safeParse(payload);
    if (!parsed.success) {
        return failure(
            parsed.error.issues[0]?.message ?? "Dia de vencimento inválido."
        );
    }

    const useCase = InstallmentFactory.makeAdjustInstallmentDeadlinesUseCase();
    const result = await useCase.execute({
        session,
        id,
        data: parsed.data,
    });

    if (result.success) {
        revalidatePath("/installments", "layout");
    }

    return result;
}
