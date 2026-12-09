"use server";

import { revalidatePath } from "next/cache";
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import type { UpdateInstallmentNameResult } from "@/modules/installments/application/use-cases/update-installment-name.use-case";
import { InstallmentFactory } from "@/modules/installments/infra/factories/installment.factory";
import {
    UpdateInstallmentNameSchema,
    type UpdateInstallmentNameInput,
} from "@/modules/installments/models/schemas/installment-edit.schema";
import { failure, type Result } from "@/types/result.types";

export async function updateInstallmentNameAction(
    id: number,
    input: UpdateInstallmentNameInput
): Promise<Result<UpdateInstallmentNameResult>> {
    const session = await SessionHandler.getSession();
    if (!session) return failure("Não autenticado");

    const parsed = UpdateInstallmentNameSchema.safeParse(input);
    if (!parsed.success) {
        return failure(parsed.error.issues[0]?.message ?? "Dados inválidos.");
    }

    const useCase = InstallmentFactory.makeUpdateInstallmentNameUseCase();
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
