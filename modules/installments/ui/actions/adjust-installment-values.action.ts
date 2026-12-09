"use server";

import { revalidatePath } from "next/cache";
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import type { AdjustInstallmentValuesResult } from "@/modules/installments/application/use-cases/adjust-installment-values.use-case";
import { InstallmentFactory } from "@/modules/installments/infra/factories/installment.factory";
import {
    AdjustInstallmentValuesSchema,
    type AdjustInstallmentValuesValues,
} from "@/modules/installments/models/schemas/installment-values.schema";
import { failure, type Result } from "@/types/result.types";

export async function adjustInstallmentValuesAction(
    id: number,
    input: AdjustInstallmentValuesValues
): Promise<Result<AdjustInstallmentValuesResult>> {
    const session = await SessionHandler.getSession();
    if (!session) return failure("Não autenticado");

    if (!Number.isInteger(id) || id <= 0) {
        return failure("Parcelamento inválido.");
    }

    const parsed = AdjustInstallmentValuesSchema.safeParse(input);
    if (!parsed.success) {
        return failure(parsed.error.issues[0]?.message ?? "Dados inválidos.");
    }

    const useCase = InstallmentFactory.makeAdjustInstallmentValuesUseCase();
    const result = await useCase.execute({
        session,
        id,
        data: parsed.data,
    });

    if (result.success) {
        revalidatePath("/installments", "layout");
        revalidatePath("/cards", "layout");
        revalidatePath("/categories", "layout");
    }

    return result;
}
