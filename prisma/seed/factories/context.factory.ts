/** Contexto financeiro compartilhado e seus membros. */
import { ContextMemberRole, ContextMemberStatus } from "../../generated/prisma/enums";
import type { SeedPrisma } from "../types";
import type { ContextScope } from "./types";

export interface MemberInput {
  partyId: number;
  role?: ContextMemberRole;
  status?: ContextMemberStatus;
  /** Padrão: o dono do contexto. */
  invitedByPartyId?: number;
  invitedAt?: Date;
}

export function buildSharedContext(ownerPartyId: number, name: string) {
  return {
    name,
    members: {
      create: {
        partyId: ownerPartyId,
        role: ContextMemberRole.OWNER,
        status: ContextMemberStatus.ACTIVE,
        joinedAt: new Date(),
      },
    },
  };
}

export async function createSharedContext(
  prisma: SeedPrisma,
  ownerPartyId: number,
  name: string
): Promise<ContextScope> {
  const context = await prisma.financialContext.create({
    data: buildSharedContext(ownerPartyId, name),
  });

  console.log(
    `  🏠 Contexto compartilhado criado: "${name}" (contextId=${context.id}, ownerId=${ownerPartyId})`
  );
  return { contextId: context.id, ownerPartyId };
}

export function buildMember(scope: ContextScope, input: MemberInput) {
  const status = input.status ?? ContextMemberStatus.ACTIVE;
  const invitedAt = input.invitedAt ?? new Date();

  return {
    contextId: scope.contextId,
    partyId: input.partyId,
    invitedByPartyId: input.invitedByPartyId ?? scope.ownerPartyId,
    role: input.role ?? ContextMemberRole.MEMBER,
    status,
    invitedAt,
    joinedAt: status !== ContextMemberStatus.PENDING ? new Date() : null,
    removedAt: status === ContextMemberStatus.REMOVED ? new Date() : null,
  };
}

export function addMember(prisma: SeedPrisma, scope: ContextScope, input: MemberInput) {
  return prisma.contextMember.create({ data: buildMember(scope, input) });
}
