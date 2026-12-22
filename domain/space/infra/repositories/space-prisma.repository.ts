import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import type { CreateSpaceWithOwner } from "../../models/space.schema";

export class SpacePrismaRepository {
  constructor(private readonly db: DbClient = prisma) {}

  /** Cria o espaço e o vínculo do dono (OWNER ativo) no mesmo comando. */
  createWithOwner = async ({ name, ownerPartyId }: CreateSpaceWithOwner): Promise<{ id: number; name: string }> => {
    return this.db.financialContext.create({
      data: {
        name,
        members: {
          create: { partyId: ownerPartyId, role: "OWNER", status: "ACTIVE", joinedAt: new Date() },
        },
      },
      select: { id: true, name: true },
    });
  };
}
