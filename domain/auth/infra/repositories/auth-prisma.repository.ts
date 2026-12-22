import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import type { CreateCredential } from "../../models/credential.schema";
import { rethrowSignupConflict } from "../unique-violation";

export class AuthPrismaRepository {
  constructor(private readonly db: DbClient = prisma) {}

  create = async (data: CreateCredential): Promise<{ partyId: number; email: string }> => {
    try {
      return await this.db.auth.create({
        data: { partyId: data.partyId, email: data.email, password: data.passwordHash },
        select: { partyId: true, email: true },
      });
    } catch (error) {
      return rethrowSignupConflict(error);
    }
  };

  updateLastLoginAt = async (partyId: number, date: Date): Promise<void> => {
    await this.db.auth.update({ where: { partyId }, data: { lastLoginAt: date } });
  };
}
