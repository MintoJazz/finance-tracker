import { MovementDomainError } from "@/domain/movements/core/movement-errors";
import type { DirectEntryRecord } from "@/domain/movements/models/direct-entry.schema";
import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import { toDirectEntryCreateData } from "../mappers/direct-entry-write.mapper";

export class MovementPrismaRepository {
    constructor(private readonly db: DbClient = prisma) {}

    /**
     * Grava o lançamento e seus movimentos numa chamada só. Todo saldo precisa ser do contexto e
     * estar ativo (`DIR-DB-003`, `DIR-DB-011`); o tipo de cada saldo é conferido por quem é o dono
     * dele, antes. Deve rodar na transação de quem monta a operação.
     */
    createEntry = async (contextId: number, entry: DirectEntryRecord): Promise<{ id: number }> => {
        const ids = [...new Set(entry.movements.map((m) => m.balanceId))];
        const balances = await this.db.balance.findMany({
            where: { id: { in: ids }, contextId, removedAt: null },
            select: { id: true },
        });
        if (balances.length !== ids.length) {
            throw new MovementDomainError("Alguma das contas do lançamento não existe ou está arquivada neste espaço.", "BALANCE_NOT_AVAILABLE");
        }

        return this.db.entry.create({ data: toDirectEntryCreateData(entry), select: { id: true } });
    };
}
