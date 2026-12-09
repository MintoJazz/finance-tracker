"use server";

import { z } from "zod";
import { failure, type Result } from "@/types/result.types";
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import { CategoryFactory } from "@/modules/categories/infra/factories/category.factory";

const TranslateIconSearchSchema = z.string().trim().max(100);

/** Traduz o termo do seletor de ícones (pt-BR) em tokens de busca em inglês. */
export async function translateIconSearchAction(
  query: string
): Promise<Result<string[]>> {
  const session = await SessionHandler.getSession();
  if (!session) return failure("Não autenticado");

  const parsed = TranslateIconSearchSchema.safeParse(query);
  if (!parsed.success) {
    return failure(parsed.error.issues[0]?.message ?? "Termo de busca inválido");
  }

  const useCase = CategoryFactory.makeTranslateIconSearchUseCase();
  return useCase.execute({ query: parsed.data });
}
