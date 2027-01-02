import { civilToUtcDate } from "@/lib/civil-date";
import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import type { CreateParty, PartyRef } from "../../models/party.schema";
import { rethrowSignupConflict } from "../unique-violation";

export class PartyPrismaRepository {
  constructor(private readonly db: DbClient = prisma) {}

  create = async (data: CreateParty): Promise<PartyRef> => {
    try {
      return await this.db.party.create({
        data: {
          name: data.name,
          documentNumber: data.documentNumber ?? null,
          // Data civil só vira Date na fronteira do Prisma (DIR-ARQ-002).
          birthDate: data.birthDate ? civilToUtcDate(data.birthDate) : null,
          phone: data.phone ?? null,
        },
        select: { id: true, name: true },
      });
    } catch (error) {
      return rethrowSignupConflict(error);
    }
  };

  updateAvatar = async (partyId: number, avatarUrl: string): Promise<void> => {
    await this.db.party.update({ where: { id: partyId }, data: { avatarUrl } });
  };

  /** Das chaves informadas, as que são foto de alguém. */
  findAvatarKeysInUse = async (keys: string[]): Promise<string[]> => {
    const rows = await this.db.party.findMany({ where: { avatarUrl: { in: keys } }, select: { avatarUrl: true } });
    return rows.flatMap((row) => row.avatarUrl ?? []);
  };
}
