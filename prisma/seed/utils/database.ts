import type { SeedPrisma } from "../types";

/** `Party` é a raiz de todos os cenários: se há alguma, o banco já foi populado. */
export async function hasSeedData(prisma: SeedPrisma): Promise<boolean> {
  return (await prisma.party.count()) > 0;
}
