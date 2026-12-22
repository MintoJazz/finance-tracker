import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import type { Credential } from "../../models/credential.schema";

export class AuthPrismaQueries {
  constructor(private readonly db: DbClient = prisma) {}

  findByEmail = async (email: string): Promise<Credential | null> => {
    const raw = await this.db.auth.findUnique({
      where: { email },
      select: { partyId: true, email: true, password: true },
    });
    if (!raw) return null;
    return { partyId: raw.partyId, email: raw.email, passwordHash: raw.password };
  };
}
