import { getInitials } from "@/lib/avatar-utils";
import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import type { Profile } from "../../models/profile.schema";

export class PartyPrismaQueries {
  constructor(private readonly db: DbClient = prisma) {}

  findProfileById = async (id: number): Promise<Profile | null> => {
    const raw = await this.db.party.findUnique({
      where: { id },
      select: { id: true, name: true, avatarUrl: true, auth: { select: { email: true } } },
    });
    if (!raw) return null;

    return {
      id: raw.id,
      name: raw.name,
      email: raw.auth?.email ?? "",
      avatarUrl: raw.avatarUrl,
      initials: getInitials(raw.name),
    };
  };

  findByDocumentNumber = async (documentNumber: string): Promise<{ id: number } | null> => {
    return this.db.party.findUnique({ where: { documentNumber }, select: { id: true } });
  };
}
