"use server";

import { revalidatePath } from "next/cache";
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import type { ChangeInstallmentCardResult } from "@/modules/installments/application/use-cases/change-installment-card.use-case";
import { InstallmentFactory } from "@/modules/installments/infra/factories/installment.factory";
import {
    ChangeInstallmentCardSchema,
    type ChangeInstallmentCardValues,
} from "@/modules/installments/models/schemas/installment-card.schema";
import { failure, type Result } from "@/types/result.types";

export async function changeInstallmentCardAction(
    id: number,
    input: ChangeInstallmentCardValues
): Promise<Result<ChangeInstallmentCardResult>> {
    const session = await SessionHandler.getSession();
    if (!session) return failure("Não autenticado");

    if (!Number.isInteger(id) || id <= 0) {
        return failure("Parcelamento inválido.");
    }

    const parsed = ChangeInstallmentCardSchema.safeParse(input);
    if (!parsed.success) {
        return failure(parsed.error.issues[0]?.message ?? "Selecione um cartão válido.");
    }

    const useCase = InstallmentFactory.makeChangeInstallmentCardUseCase();
    const result = await useCase.execute({
        session,
        id,
        data: parsed.data,
    });

    if (result.success) {
        revalidatePath("/installments", "layout");
        revalidatePath("/cards", "layout");
    }

    return result;
}
