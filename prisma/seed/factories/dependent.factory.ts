/** `Party` gerenciada (sem `Auth`) que representa filhos e dependentes. */
import { civilToUtcDate } from "@/lib/civil-date";
import type { SeedPrisma } from "../types";

export interface DependentInput {
  name: string;
  birthDate?: string;
}

export function buildDependent(managerPartyId: number, input: DependentInput) {
  return {
    name: input.name,
    birthDate: input.birthDate ? civilToUtcDate(input.birthDate) : null,
    managedByPartyId: managerPartyId,
  };
}

export function createDependent(
  prisma: SeedPrisma,
  managerPartyId: number,
  input: DependentInput
) {
  return prisma.party.create({ data: buildDependent(managerPartyId, input) });
}
