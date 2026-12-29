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

  /**
   * Como chamar cada espaço para quem está fora dele: o nome do dono ativo ou, sem dono, o do espaço.
   * Não checa acesso: peça só os espaços ligados a uma conta de quem consulta.
   */
  findSpaceIdentities = async (contextIds: number[]): Promise<Map<number, string>> => {
    if (contextIds.length === 0) return new Map();
    const rows = await this.db.financialContext.findMany({
      where: { id: { in: contextIds } },
      select: {
        id: true,
        name: true,
        members: {
          where: { role: "OWNER", status: "ACTIVE" },
          orderBy: { createdAt: "asc" },
          take: 1,
          select: { party: { select: { name: true } } },
        },
      },
    });

    return new Map(rows.map(({ id, name, members }) => [id, members[0]?.party.name ?? name]));
  };
}
