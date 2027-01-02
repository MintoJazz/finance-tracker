import { cache } from "react";
import { prisma } from "./prisma";

/** Versão atual das sessões da pessoa; `null` se ela não tem credencial. Uma consulta por requisição. */
export const getSessionVersion = cache(async (partyId: number): Promise<number | null> => {
  const auth = await prisma.auth.findUnique({ where: { partyId }, select: { sessionVersion: true } });
  return auth?.sessionVersion ?? null;
});
