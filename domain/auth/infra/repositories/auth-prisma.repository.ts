import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import type { CreateCredential } from "../../models/credential.schema";
import { rethrowSignupConflict } from "../unique-violation";

export class AuthPrismaRepository {
  constructor(private readonly db: DbClient = prisma) {}

  create = async (data: CreateCredential): Promise<{ partyId: number; email: string }> => {
    try {
      return await this.db.auth.create({
        data: { partyId: data.partyId, email: data.email, password: data.passwordHash, emailVerifiedAt: data.emailVerifiedAt },
        select: { partyId: true, email: true },
      });
    } catch (error) {
      return rethrowSignupConflict(error);
    }
  };

  /** Troca a senha e derruba as sessões abertas. Quem chegou aqui provou que lê o e-mail da conta. */
  replacePassword = async (partyId: number, passwordHash: string, at: Date): Promise<void> => {
    await this.db.auth.update({
      where: { partyId },
      data: { password: passwordHash, emailVerifiedAt: at, sessionVersion: { increment: 1 } },
    });
  };

  updateLastLoginAt = async (partyId: number, date: Date): Promise<void> => {
    await this.db.auth.update({ where: { partyId }, data: { lastLoginAt: date } });
  };
}
