"use server";

import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import { InstallmentFactory } from "@/modules/installments/infra/factories/installment.factory";
import type { InstallmentListItem } from "@/modules/installments/models/schemas/installment-item.schema";
import { failure, type Result } from "@/types/result.types";

export async function getInstallmentByIdAction(
    balanceId: number
): Promise<Result<InstallmentListItem>> {
    const session = await SessionHandler.getSession();
    if (!session) return failure("Não autenticado");

    const useCase = InstallmentFactory.makeGetInstallmentByIdUseCase();
    return await useCase.execute({ session, balanceId });
}
