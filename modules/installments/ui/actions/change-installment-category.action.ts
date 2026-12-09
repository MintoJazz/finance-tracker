"use server";

import { revalidatePath } from "next/cache";
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import type { ChangeInstallmentCategoryResult } from "@/modules/installments/application/use-cases/change-installment-category.use-case";
import { InstallmentFactory } from "@/modules/installments/infra/factories/installment.factory";
import {
    ChangeInstallmentCategorySchema,
    type ChangeInstallmentCategoryValues,
} from "@/modules/installments/models/schemas/installment-category.schema";
import { failure, type Result } from "@/types/result.types";

export async function changeInstallmentCategoryAction(
    id: number,
    input: ChangeInstallmentCategoryValues
): Promise<Result<ChangeInstallmentCategoryResult>> {
    const session = await SessionHandler.getSession();
    if (!session) return failure("Não autenticado");

    const parsed = ChangeInstallmentCategorySchema.safeParse(input);
    if (!parsed.success) {
        return failure(parsed.error.issues[0]?.message ?? "Dados inválidos.");
    }

    const useCase = InstallmentFactory.makeChangeInstallmentCategoryUseCase();
    const result = await useCase.execute({
        session,
        id,
        data: parsed.data,
    });

    if (result.success) {
        revalidatePath("/installments", "layout");
        revalidatePath("/categories", "layout");
        revalidatePath("/cards", "layout");
    }

    return result;
}
