import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import { resolveSpaceAccess } from "../../core/space-access";
import type { ContextMember } from "../../models/context-member.schema";
import type { SpaceAccess } from "../../models/space-access.schema";

export class ContextMemberPrismaQueries {
  constructor(private readonly db: DbClient = prisma) {}

  findByContextAndParty = async (contextId: number, partyId: number): Promise<ContextMember | null> => {
    return this.db.contextMember.findUnique({
      where: { contextId_partyId: { contextId, partyId } },
      select: { contextId: true, partyId: true, role: true, status: true },
    });
  };

  findSpaceAccess = async (contextId: number, partyId: number): Promise<SpaceAccess | null> => {
    return resolveSpaceAccess(await this.findByContextAndParty(contextId, partyId));
  };
}
