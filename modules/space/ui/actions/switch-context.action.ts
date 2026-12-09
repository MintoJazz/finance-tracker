"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import { SpaceFactory } from "@/modules/space/infra/factories/space.factory";
import { failure, success, Result } from "@/types/result.types";

const SwitchContextSchema = z.number().int().positive();

export async function switchContextAction(targetContextId: number): Promise<Result<{ contextId: number }>> {
  const session = await SessionHandler.getSession();
  if (!session) {
    return failure("Não autenticado");
  }

  const parsed = SwitchContextSchema.safeParse(targetContextId);
  if (!parsed.success) {
    return failure("Espaço inválido");
  }

  const switchContextUseCase = SpaceFactory.makeSwitchContext();
  const result = await switchContextUseCase.execute({
    partyId: session.partyId,
    targetContextId: parsed.data,
  });

  if (!result.success) {
    return result;
  }

  await SessionHandler.create(session.partyId, parsed.data);
  // revalidate-layout: trocar de espaço muda a sessão e todos os dados de todas as telas.
  revalidatePath("/", "layout");
  return success({ contextId: parsed.data });
}
