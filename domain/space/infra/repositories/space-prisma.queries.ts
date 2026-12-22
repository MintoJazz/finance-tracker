import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import type { UserContextOption } from "../../models/user-context-option.schema";

export class SpacePrismaQueries {
  constructor(private readonly db: DbClient = prisma) {}

  /** Espaço padrão do login: o mais antigo em que a pessoa é dona ativa. */
  findDefaultByParty = async (partyId: number): Promise<{ contextId: number } | null> => {
    return this.db.contextMember.findFirst({
      where: { partyId, role: "OWNER", status: "ACTIVE" },
      orderBy: { createdAt: "asc" },
      select: { contextId: true },
    });
  };

  /** Espaços em que a pessoa é membro ativo, por papel e depois por criação do vínculo. */
  findActiveByParty = async (partyId: number): Promise<UserContextOption[]> => {
    const rows = await this.db.contextMember.findMany({
      where: { partyId, status: "ACTIVE" },
      select: { role: true, financialContext: { select: { id: true, name: true } } },
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    });

    return rows.map(({ role, financialContext }) => ({
      id: financialContext.id,
      name: financialContext.name,
      role,
      isDefault: role === "OWNER",
    }));
  };
}
