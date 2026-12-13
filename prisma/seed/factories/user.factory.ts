/** Usuário: `Party` + `Auth` + contexto padrão do qual é dono. */
import { civilToUtcDate } from "@/lib/civil-date";
import { ContextMemberRole, ContextMemberStatus } from "../../generated/prisma/enums";
import type { SeedPrisma } from "../types";
import type { ContextScope } from "./types";

export interface UserInput {
  name: string;
  email: string;
  birthDate?: string;
  phone?: string;
  defaultContextName: string;
}

export function buildUser(input: UserInput, passwordHash: string) {
  return {
    name: input.name,
    birthDate: input.birthDate ? civilToUtcDate(input.birthDate) : null,
    phone: input.phone ?? null,
    auth: {
      create: { email: input.email, password: passwordHash },
    },
    contexts: {
      create: {
        role: ContextMemberRole.OWNER,
        status: ContextMemberStatus.ACTIVE,
        joinedAt: new Date(),
        financialContext: {
          create: { name: input.defaultContextName },
        },
      },
    },
  };
}

/** Devolve o escopo do contexto padrão do usuário criado. */
export async function createUser(
  prisma: SeedPrisma,
  passwordHash: string,
  input: UserInput
): Promise<ContextScope> {
  const party = await prisma.party.create({
    data: buildUser(input, passwordHash),
    include: { contexts: true },
  });
  const contextId = party.contexts[0].contextId;

  console.log(`  ✔ Usuário criado: ${input.email} (partyId=${party.id}, contextId=${contextId})`);
  return { contextId, ownerPartyId: party.id };
}
